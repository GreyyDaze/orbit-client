import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useBoard(id: string, adminToken?: string, options: any = {}) {
  return useQuery({
    queryKey: ["board", id, adminToken],
    queryFn: () => api.getBoard(id, adminToken),
    retry: 0,
    ...options,
  });
}

export function useBoardPermissions(id: string, adminToken?: string, options: any = {}) {
  return useQuery({
    queryKey: ["board_permissions", id, adminToken],
    queryFn: () => api.checkPermissions(id, adminToken),
    retry: 1,
    ...options
  });
}

export function useUpdateBoard(id: string, adminToken?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.updateBoard(id, data, adminToken),
    onMutate: async (updatedBoard) => {
      await queryClient.cancelQueries({ queryKey: ["board", id] });
      const previousBoard = queryClient.getQueryData(["board", id]);
      queryClient.setQueryData(["board", id], (old: any) => ({ ...old, ...updatedBoard }));
      return { previousBoard };
    },
    onError: (err, newBoard, context) => {
      if (context?.previousBoard) {
        queryClient.setQueryData(["board", id], context.previousBoard);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["board", id] });
    },
  });
}

export function useDeleteBoard(id: string, adminToken?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.deleteBoard(id, adminToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board", id] });
      queryClient.invalidateQueries({ queryKey: ["notes", id] });
    }
  });
}

export function useNotes(boardId: string, options: any = {}) {
  const { search, adminToken, ...rest } = options;
  return useQuery({
    queryKey: ["notes", boardId, search, adminToken],
    queryFn: async () => {
      try {
        const data = await api.getNotes(boardId, { search, adminToken });
        // Handle pagination (DRF usually returns { results: [...] })
        if (data && Array.isArray(data.results)) {
          return data.results;
        }
        return Array.isArray(data) ? data : [];
      } catch (err) {
        console.error("Failed to fetch notes, using empty local state", err);
        return [];
      }
    },
    retry: 0,
    ...rest,
  });
}

export function useCreateNote(boardId: string, adminToken?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (noteData: any) => api.createNote({ ...noteData, board: boardId }, adminToken),
    onMutate: async (newNote) => {
      await queryClient.cancelQueries({ queryKey: ["notes", boardId] });
      const previousNotes = queryClient.getQueryData(["notes", boardId]);
      
      const optimisticNote = {
        ...newNote,
        id: `temp-${Date.now()}`,
        upvotes: 0,
      };

      queryClient.setQueriesData({ queryKey: ["notes", boardId] }, (old: any) => {
        if (!old) return [optimisticNote];
        return [...old, optimisticNote];
      });

      return { previousNotes };
    },
    onError: (err, newNote, context) => {
      if (context?.previousNotes) {
        queryClient.setQueryData(["notes", boardId], context.previousNotes);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes", boardId] });
    },
  });
}

export function useUpdateNote(boardId: string, adminToken?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }: any) => api.updateNote(id, data, boardId, adminToken),
    onMutate: async (updatedNote) => {
      await queryClient.cancelQueries({ queryKey: ["notes", boardId] });
      const previousNotes = queryClient.getQueryData(["notes", boardId]);
      
      queryClient.setQueriesData({ queryKey: ["notes", boardId] }, (old: any) => {
        if (!old) return [];
        return old.map((n: any) => {
          if (n.id === updatedNote.id) {
            return {
               ...n,
               ...updatedNote,
               is_upvoted: updatedNote.is_upvoted !== undefined ? updatedNote.is_upvoted : n.is_upvoted
            };
          }
          return n;
        });
      });

      return { previousNotes };
    },
    onError: (err, newNote, context) => {
      if (context?.previousNotes) {
        queryClient.setQueryData(["notes", boardId], context.previousNotes);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes", boardId] });
    },
  });
}

export function useDeleteNote(boardId: string, adminToken?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.deleteNote(id, boardId, adminToken),
    onMutate: async (noteId) => {
      await queryClient.cancelQueries({ queryKey: ["notes", boardId] });
      const previousNotes = queryClient.getQueryData(["notes", boardId]);
      
      queryClient.setQueriesData({ queryKey: ["notes", boardId] }, (old: any) => {
        if (!old) return [];
        return old.filter((n: any) => n.id !== noteId);
      });

      return { previousNotes };
    },
    onError: (err, noteId, context) => {
      if (context?.previousNotes) {
        queryClient.setQueryData(["notes", boardId], context.previousNotes);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes", boardId] });
    },
  });
}

export function useUpvoteNote(boardId: string, adminToken?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.upvoteNote(id, boardId, adminToken),
    onMutate: async (noteId) => {
      await queryClient.cancelQueries({ queryKey: ["notes", boardId] });
      const previousNotes = queryClient.getQueryData(["notes", boardId]);
      
      queryClient.setQueriesData({ queryKey: ["notes", boardId] }, (old: any) => {
        if (!old) return [];
        return old.map((n: any) => {
          if (n.id === noteId) {
            const isRemoving = n.is_upvoted;
            return { 
              ...n, 
              upvotes: Math.max(0, (n.upvotes || 0) + (isRemoving ? -1 : 1)),
              is_upvoted: !isRemoving
            };
          }
          return n;
        });
      });

      return { previousNotes };
    },
    onError: (err, noteId, context) => {
      if (context?.previousNotes) {
        queryClient.setQueryData(["notes", boardId], context.previousNotes);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes", boardId] });
    },
  });
}
