import { useState, useEffect } from 'react';
import { getGhostID, saveGhostID } from '../utils/ghostStorage';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface UseGhostIdentityReturn {
  ghostId: string | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * useGhostIdentity Hook
 * 
 * Manages the Ghost ID lifecycle:
 * 1. Check IndexedDB for existing ID
 * 2. If not found, request new ID from backend
 * 3. Store encrypted ID in IndexedDB
 * 4. Provide ID for all API requests
 * 
 * IMPORTANT: Ghost ID persists across login/logout.
 * It only changes if user manually resets or switches devices.
 */
export function useGhostIdentity(): UseGhostIdentityReturn {
  const [ghostId, setGhostId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function initializeGhost() {
      try {
        // Step 1: Check for existing Ghost ID
        let existingId = await getGhostID();
        
        if (existingId) {
          setGhostId(existingId);
          setIsLoading(false);
          return;
        }

        // Logic check: If user is authenticated, they should already have 
        // a ghost_id from their user profile. Don't generate a new one.
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        const userDataStr = typeof window !== 'undefined' ? localStorage.getItem('user_data') : null;
        
        if (token && userDataStr) {
          try {
            const userData = JSON.parse(userDataStr);
            if (userData.ghost_id) {
              await saveGhostID(userData.ghost_id);
              setGhostId(userData.ghost_id);
              setIsLoading(false);
              return;
            }
          } catch (e) {
            console.error("Local storage sync failed", e);
          }
        }

        // Step 2: Request new Ghost ID from backend
        const response = await fetch(`${API_URL}/api/v1/identity/ghost/generate/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to generate Ghost ID');
        }

        const data = await response.json();
        const newGhostId = data.ghost_id;

        // Step 3: Save encrypted ID to IndexedDB
        await saveGhostID(newGhostId);
        setGhostId(newGhostId);
        
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    }

    initializeGhost();
  }, []);

  return { ghostId, isLoading, error };
}
