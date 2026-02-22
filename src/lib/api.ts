import { getGhostID, saveGhostID } from '@/utils/ghostStorage';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: RequestMethod;
  body?: any;
  headers?: Record<string, string>;
  token?: string; // Admin token or explicit override
}

let generationPromise: Promise<string | null> | null = null;
let refreshPromise: Promise<string | null> | null = null;

async function fetchWithAuth(endpoint: string, options: RequestOptions = {}): Promise<any> {
  const { method = 'GET', body, headers = {}, token } = options;

  let ghostId = await getGhostID();
  
  // Lazy identity generation: ONLY for state-changing requests (POST, PUT, PATCH, DELETE)
  const isStateChanging = method !== 'GET';
  
  if (!ghostId && isStateChanging 
      && !endpoint.includes('/identity/ghost/generate/')
      && !endpoint.includes('/identity/otp-send/')
      && !endpoint.includes('/identity/otp-verify/')
  ) {
    if (!generationPromise) {
      generationPromise = (async () => {
        try {
          const res = await fetch(`${API_URL}/api/v1/identity/ghost/generate/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          if (res.ok) {
            const data = await res.json();
            if (data.ghost_id) {
              await saveGhostID(data.ghost_id);
              return data.ghost_id;
            }
          }
        } catch (e) {
          console.error('[API] Identity generation failed:', e);
        } finally {
          generationPromise = null;
        }
        return null;
      })();
    }
    ghostId = await generationPromise;
  }

  const accessToken = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (ghostId) {
    finalHeaders['X-Ghost-ID'] = ghostId;
  }

  if (accessToken) {
    finalHeaders['Authorization'] = `Bearer ${accessToken}`;
  }

  // Admin token override or specific header
  if (token) {
    finalHeaders['X-Admin-Token'] = token;
  }

  const response = await fetch(`${API_URL}/api/v1${endpoint}`, {
    method,
    headers: finalHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    
    // Check for expired token
    if (response.status === 401 && errorData.code === 'token_not_valid' && typeof window !== 'undefined') {
      const refreshToken = localStorage.getItem('refresh_token');
      
      if (refreshToken) {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            try {
              const res = await fetch(`${API_URL}/api/v1/identity/refresh/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh: refreshToken })
              });
              
              if (res.ok) {
                const data = await res.json();
                localStorage.setItem('access_token', data.access);
                if (data.refresh) localStorage.setItem('refresh_token', data.refresh);
                return data.access;
              }
            } catch (e) {
              console.error('[API] Token refresh failed:', e);
            } finally {
              refreshPromise = null;
            }
            return null;
          })();
        }
        
        const newAccessToken = await refreshPromise;
        if (newAccessToken) {
          return fetchWithAuth(endpoint, { ...options });
        }
      }
      
      // Refresh failed or no refresh token
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user_data');
      if (window.location.pathname !== '/') {
        window.location.href = '/?expired=true';
      }
    }

    const error: any = new Error(errorData.detail || `API Error: ${response.status}`);
    error.code = errorData.code;
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const api = {
  // --- Identity ---
  generateGhostIdentity: async () => {
    const response = await fetchWithAuth('/identity/ghost/generate/', { method: 'POST' });
    if (response && response.ghost_id) {
      await saveGhostID(response.ghost_id);
    }
    return response;
  },
  
  migrateGhostData: (sourceGhostId: string) => 
    fetchWithAuth('/identity/ghost/migrate/', { method: 'POST', body: { source_ghost_id: sourceGhostId } }),
  
  sendOtp: (email: string): Promise<any> => 
    fetchWithAuth('/identity/otp-send/', { method: 'POST', body: { email } }),
  
  verifyOtp: (email: string, code: string, ghostId: string) =>
    fetchWithAuth('/identity/otp-verify/', { method: 'POST', body: { email, code, ghost_id: ghostId } }),
  
  logout: (refreshToken: string) =>
    fetchWithAuth('/identity/logout/', { method: 'POST', body: { refresh: refreshToken } }),
  
  refreshToken: (refresh: string) =>
    fetchWithAuth('/identity/refresh/', { method: 'POST', body: { refresh } }),

  updateProfile: (data: { username: string }) =>
    fetchWithAuth('/identity/profile/', { method: 'PATCH', body: data }),

  // --- Payments ---
  createCheckoutSession: () =>
    fetchWithAuth('/payments/create-checkout-session/', { method: 'POST' }),

  getGhostProfile: () => 
    fetchWithAuth('/identity/ghost/me/'),

  // --- Boards ---
  getBoard: (id: string, adminToken?: string) => 
    fetchWithAuth(`/workspace/boards/${id}/`, { token: adminToken }),
  
  updateBoard: (id: string, data: any, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${id}/`, { method: 'PATCH', body: data, token: adminToken }),
  
  createBoard: (data: { title?: string; is_public?: boolean }) =>
    fetchWithAuth('/workspace/boards/', { method: 'POST', body: data }),

  // Ownership & Discovery
  claimBoard: (id: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${id}/claim/`, { method: 'POST', token: adminToken }),
  
  revokeLink: (id: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${id}/revoke-link/`, { method: 'POST', token: adminToken }),
  
  getDiscoveryBoards: (params?: string) =>
    fetchWithAuth(`/workspace/boards/discover/?${params || ''}`),
  
  getMyBoards: () => fetchWithAuth('/workspace/boards/my-boards/'),
  
  getBoardHistory: () => fetchWithAuth('/workspace/boards/history/'),

  checkPermissions: (id: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/check_permissions/?board=${id}`, { token: adminToken }),

  deleteBoard: (id: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${id}/`, { method: 'DELETE', token: adminToken }),

  inviteUser: (boardId: string, email: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${boardId}/invite/`, { method: 'POST', body: { email }, token: adminToken }),
  
  removeInvite: (boardId: string, email: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${boardId}/invite/`, { method: 'DELETE', body: { email }, token: adminToken }),

  getInvitedBoards: () => fetchWithAuth('/workspace/boards/invited/'),

  // Access Requests
  requestAccess: (boardId: string, data: { email?: string; message?: string }) =>
    fetchWithAuth(`/workspace/boards/${boardId}/request-access/`, { method: 'POST', body: data }),

  getAccessRequests: (boardId: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${boardId}/access-requests/`, { token: adminToken }),

  handleAccessRequest: (boardId: string, requestId: number, status: 'APPROVED' | 'REJECTED', adminToken?: string) =>
    fetchWithAuth(`/workspace/boards/${boardId}/access-requests/`, { 
      method: 'PATCH', 
      body: { request_id: requestId, status }, 
      token: adminToken 
    }),

  // --- Notes ---
  getNotes: (boardId: string, options?: { adminToken?: string; search?: string; paginate?: boolean }) => {
    let url = `/workspace/notes/?board=${boardId}`;
    if (options?.search) url += `&search=${encodeURIComponent(options.search)}`;
    if (options?.paginate === false) url += `&paginate=false`;
    return fetchWithAuth(url, { token: options?.adminToken });
  },

  getCreatedNotes: (search?: string, paginate: boolean = true, boardId?: string) => {
    let url = `/workspace/notes/created-by-me/`;
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (!paginate) params.append('paginate', 'false');
    if (boardId) params.append('board', boardId);
    const qs = params.toString();
    return fetchWithAuth(`${url}${qs ? `?${qs}` : ''}`);
  },
  
  getUpvotedNotes: (search?: string, paginate: boolean = true, boardId?: string) => {
    let url = `/workspace/notes/upvoted-by-me/`;
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (!paginate) params.append('paginate', 'false');
    if (boardId) params.append('board', boardId);
    const qs = params.toString();
    return fetchWithAuth(`${url}${qs ? `?${qs}` : ''}`);
  },
    
  createNote: (data: any, adminToken?: string) => 
    fetchWithAuth('/workspace/notes/', { method: 'POST', body: data, token: adminToken }),
    
  updateNote: (id: string, data: any, boardId?: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/notes/${id}/`, { method: 'PATCH', body: data, token: adminToken }),
    
  deleteNote: (id: string, boardId?: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/notes/${id}/`, { method: 'DELETE', token: adminToken }),
    
  upvoteNote: (id: string, boardId?: string, adminToken?: string) =>
    fetchWithAuth(`/workspace/notes/${id}/toggle_upvote/`, { method: 'POST', token: adminToken }),
};
