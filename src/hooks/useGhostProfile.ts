import { useQuery } from '@tanstack/react-query';
import { useGhostIdentity } from './useGhostIdentity';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface GhostProfile {
  ghost_id: string;
  is_pro: boolean;
  created_at: string;
  board_count: number;
  board_limit: number | null;
  is_soft_deleted: boolean;
  has_account: boolean;
}

export function useGhostProfile() {
  const { ghostId } = useGhostIdentity();

  return useQuery({
    queryKey: ['ghost-profile', ghostId],
    queryFn: async () => {
      if (!ghostId) return null;
      
      const response = await fetch(`${API_URL}/api/v1/identity/ghost/me/`, {
        headers: {
          'X-Ghost-ID': ghostId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch ghost profile');
      }

      return response.json() as Promise<GhostProfile>;
    },
    enabled: !!ghostId,
    // Profile info changes on payment (webhook), but we should probably refetch 
    // when we suspect a change or periodically.
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
