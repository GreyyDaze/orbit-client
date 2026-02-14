
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface WebSocketMessage {
  type: 'NOTE_CREATED' | 'NOTE_UPDATED' | 'NOTE_DELETED' | 'BOARD_UPDATED' | 'BOARD_DELETED' | 'ACCESS_GRANTED' | 'ACCESS_REJECTED';
  payload: any;
}

export function useBoardSocket(boardId: string) {
  const queryClient = useQueryClient();
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!boardId) return;

    // determine transport scheme
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    
    // Construct robust WebSocket URL
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    // Remove protocol and trailing slash
    const host = baseUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const wsUrl = `${protocol}//${host}/ws/board/${boardId}/`;

    console.log(`Connecting to WebSocket: ${wsUrl}`); // Debug log

    const connect = () => {
      console.log(`[WS] Attempting to connect: ${wsUrl}`);
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log('[WS] Connected to board socket');
      };

      socket.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (e) {
          console.error('[WS] Failed to parse message', e);
        }
      };

      socket.onclose = (event) => {
        console.log(`[WS] Socket closed (code=${event.code}). Retrying in 3s...`);
        socketRef.current = null;
        setTimeout(connect, 3000);
      };

      socket.onerror = (error) => {
        // console.error('[WS] Socket error details:', {
        //   url: wsUrl,
        //   readyState: socket.readyState,
        //   error
        // });
      };
    };

    const handleMessage = (message: WebSocketMessage) => {
      const { type, payload } = message;
      
      // 1. Handle Board-Level Global Events (Outside of Note Query Update)
      if (type === 'BOARD_UPDATED') {
        queryClient.setQueriesData(
          { queryKey: ['board', boardId], exact: false },
          (oldBoard: any) => oldBoard ? { ...oldBoard, ...payload } : oldBoard
        );
        return;
      }

      if (type === 'BOARD_DELETED') {
        window.dispatchEvent(new CustomEvent('board-deleted', { detail: { boardId: payload.id } }));
        return;
      }

      if (type === 'ACCESS_GRANTED') {
        queryClient.invalidateQueries({ queryKey: ['board', boardId] });
        queryClient.invalidateQueries({ queryKey: ['notes', boardId] });
        return;
      }

      if (type === 'ACCESS_REJECTED') {
        window.dispatchEvent(new CustomEvent('access-rejected', { 
          detail: { 
            email: payload.email,
            ghostId: payload.ghost_id
          } 
        }));
        return;
      }
      
      // 2. Handle Note-Specific Events
      queryClient.setQueriesData(
        { queryKey: ['notes', boardId], exact: false },
        (oldNotes: any[] | undefined) => {
          if (!oldNotes) return oldNotes;

          switch (type) {
            case 'NOTE_CREATED':
              if (oldNotes.find(n => n.id === payload.id)) return oldNotes;
              return [...oldNotes, payload];
              
            case 'NOTE_UPDATED':
              return oldNotes.map(note => {
                if (note.id !== payload.id) return note;
                
                const hasChanged = 
                  note.content !== payload.content || 
                  note.position_x !== payload.position_x || 
                  note.position_y !== payload.position_y ||
                  note.upvotes !== payload.upvotes ||
                  note.is_anonymous_to_public !== payload.is_anonymous_to_public ||
                  note.author_label !== payload.author_label;

                if (!hasChanged) return note;

                const { is_upvoted, is_author, ...safePayload } = payload;
                return { ...note, ...safePayload };
              });
              
            case 'NOTE_DELETED':
              return oldNotes.filter(note => note.id !== payload.id);
              
            default:
              return oldNotes;
          }
        }
      );
    };

    connect();

    return () => {
      if (socketRef.current) {
        socketRef.current.onclose = null; // Prevent retry loop during unmount
        socketRef.current.close();
      }
    };
  }, [boardId, queryClient]);
}
