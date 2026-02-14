"use client";

import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence, useMotionValue } from "framer-motion";
import { Home, Layers, Lock, Plus } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { getGhostID } from "@/utils/ghostStorage";
import { BoardCanvas } from "@/components/board/BoardCanvas";
import { Note } from "@/components/board/Note";
import BoardHeader from "@/components/BoardHeader";
import { NOTE_COLORS, BACKEND_COLOR_MAP, INV_COLOR_MAP, type NoteColor } from "@/utils/constants";
import { toast } from "sonner";
import { 
  useBoard, 
  useNotes, 
  useBoardPermissions,
  useCreateNote, 
  useUpdateNote, 
  useDeleteNote, 
  useUpdateBoard,
  useDeleteBoard,
  useUpvoteNote 
} from "@/hooks/useBoardData";
import { AuthOverlay } from "@/components/auth/AuthOverlay";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { useBoardSocket } from "@/hooks/useBoardSocket";

export default function BoardPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [adminTokenFromUrl, setAdminTokenFromUrl] = useState<string | null>(null);

  const [selectedColor, setSelectedColor] = useState<NoteColor>("almond");
  const [noteZIndices, setNoteZIndices] = useState<Record<string, number>>({});
  const [maxZIndex, setMaxZIndex] = useState(10);
  
  // Auth State
  const { user, logout } = useAuth();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Get admin token from URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('admin');
      const isNew = params.get('new') === 'true';
      
      if (token) setAdminTokenFromUrl(token);
      
      // If flagged as 'new', trigger the onboarding modal
      if (isNew) {
        setShowAutoSettings(token || localStorage.getItem(`admin_token_${id}`));
      }
    }
  }, [id]);

  const [showAutoSettings, setShowAutoSettings] = useState<string | null>(null);

  // Master Link Security & URL Cleanup
  useEffect(() => {
    if (adminTokenFromUrl && typeof window !== 'undefined') {
      // 1. Persist the token
      localStorage.setItem(`admin_token_${id}`, adminTokenFromUrl);
      
      // 2. Clean the URL (Privacy & Aesthetics)
      // We do this in a very small timeout to ensure the state above (showAutoSettings) 
      // has reached the Header before the query param is gone.
      const timer = setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete('admin');
        url.searchParams.delete('new');
        window.history.replaceState({}, '', url.toString());
      }, 500); // Wait longer to ensure modal triggers

      return () => clearTimeout(timer);
    }
  }, [adminTokenFromUrl, id]);

  const adminToken = typeof window !== 'undefined' ? localStorage.getItem(`admin_token_${id}`) : null;

  // React Query Hooks
  const { data: board, isLoading: isBoardLoading, error: boardError, refetch: refetchBoard } = useBoard(id, adminToken || undefined);
  
  // Only fetch notes and permissions if the board was successfully found
  const hasBoard = !!board && !boardError;

  const { data: notes = [], isLoading: isNotesLoading, error: notesError, refetch: refetchNotes } = useNotes(id, { 
    enabled: hasBoard,
    paginate: false, // Spatial boards need all notes visible at once
    adminToken: adminToken || undefined
  });

  // Authoritative permissions check from server
  const { data: permissions } = useBoardPermissions(id, adminToken || undefined, { 
    enabled: hasBoard 
  });
  
  // Cast data to avoid TS errors
  const safeBoard = board as any;
  const safeNotes = notes as any[];
  
  // Force render after timeout to prevent infinite loading
  const [forceRender, setForceRender] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setForceRender(true), 3000);
    return () => clearTimeout(timer);
  }, []);
  
  // Handle Access Constraints
  const isBoardAdmin = (permissions as any)?.is_admin || safeBoard?.secret_admin_token === adminToken;
  const isClaimedByMe = safeBoard?.is_claimed && user && safeBoard?.owner?.id === user?.id;

  // Mirror Identity Logic:
  // If we have a Master Key but the board is NOT claimed, 
  // we want to adopt the Creator's ID so we can claim it ourselves.
  useEffect(() => {
    if (isBoardAdmin && !safeBoard?.is_claimed && safeBoard?.creator_ghost) {
      const mirrorIdentity = async () => {
        const currentId = await getGhostID();
        if (currentId !== safeBoard.creator_ghost) {
          const { saveGhostID } = await import('@/utils/ghostStorage');
          await saveGhostID(safeBoard.creator_ghost);
          // Reload to apply new identity context
          window.location.reload();
        }
      };
      mirrorIdentity();
    }
  }, [isBoardAdmin, safeBoard?.is_claimed, safeBoard?.creator_ghost]);

  // Handle Private/Auth Enforcements
  const [isBoardDeleted, setIsBoardDeleted] = useState(false);
  
  useEffect(() => {
    const handleDeleted = (e: any) => {
      if (e.detail?.boardId === id) {
        setIsBoardDeleted(true);
      }
    };
    window.addEventListener('board-deleted', handleDeleted);
    return () => window.removeEventListener('board-deleted', handleDeleted);
  }, [id]);

  const boardErrorCode = (boardError as any)?.code;
  const isBoardNotFound = (boardError as any)?.status === 404 || boardErrorCode === 'board_not_found' || isBoardDeleted;
  const isPrivateAccess = (boardError as any)?.status === 403 || boardErrorCode === 'private_board' || (safeBoard && !safeBoard.is_public && !isBoardAdmin && !(user && safeBoard.invites?.some((i: any) => i.email === user.email)));
  
  // Management Lock: Only owner can rename or change settings
  const isManagementLocked = safeBoard?.is_claimed && !isClaimedByMe;
  
  // Contribution Lock: Only blocked on private boards where user is not permitted
  const isContributionLocked = safeBoard && !safeBoard.is_public && !isBoardAdmin && !(user && safeBoard.invites?.some((i: any) => i.email === user.email));

  // Admin visibility: If using Master Link on a claimed board, suggest signing in to verify identity
  const shouldPromptAuthForAdmin = isBoardAdmin && adminToken && safeBoard?.is_claimed && !isClaimedByMe && !user;

  // Management vs Contribution:
  // - Management: renaming board, changing visibility, revoking links. (Owner only)
  // - Contribution: add note, upvote note, delete OWN note. (Allowed on Public boards)

  useEffect(() => {
    const handleRejected = (e: any) => {
      const myGhostId = getGhostID();
      const isMe = (user && e.detail?.email === user.email) || (e.detail?.ghostId === myGhostId);
      
      if (isMe) {
        setRequestStatus('IDLE');
        toast.error("Access request was denied by the owner.");
      }
    };
    window.addEventListener('access-rejected', handleRejected);
    return () => window.removeEventListener('access-rejected', handleRejected);
  }, [user]);

  useEffect(() => {
    if (shouldPromptAuthForAdmin) {
       setIsAuthOpen(true);
       setAuthMode('login');
    }
    
    // Auto-open auth if session expired
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === 'true') {
        setIsAuthOpen(true);
      }
    }
  }, [shouldPromptAuthForAdmin]);

  const createNoteMutation = useCreateNote(id, adminToken || undefined);
  const updateNoteMutation = useUpdateNote(id, adminToken || undefined);
  const deleteNoteMutation = useDeleteNote(id, adminToken || undefined);
  const updateBoardMutation = useUpdateBoard(id, adminToken || undefined);
  const deleteBoardMutation = useDeleteBoard(id, adminToken || undefined);
  const upvoteNoteMutation = useUpvoteNote(id, adminToken || undefined);

  // Request Entry State
  const [requestStatus, setRequestStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const handleRequestEntry = async () => {
    if (!user) {
      setIsAuthOpen(true);
      setAuthMode('login');
      return;
    }

    setRequestStatus('LOADING');
    try {
      await api.requestAccess(id, { 
        email: user.email,
        message: `User ${user.username || 'Anonymous'} requested access via email.` 
      });
      setRequestStatus('SUCCESS');
      toast.success("Request sent! The owner will review your access.");
    } catch (err: any) {
      console.error("Request access failed:", err);
      setRequestStatus('ERROR');
      toast.error(err.message || "Failed to send request.");
    }
  };

  // Real-time Updates
  useBoardSocket(id);

  // Canvas Control
  const canvasX = useMotionValue(0);
  const canvasY = useMotionValue(0);

  const [createdNoteIds, setCreatedNoteIds] = useState<Set<string>>(new Set());

  // Load local state from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedNotes = localStorage.getItem(`my_notes_${id}`);
      if (savedNotes) setCreatedNoteIds(new Set(JSON.parse(savedNotes)));
    }
  }, [id]);

  // Center view on origin and track history when board loads
  useEffect(() => {
    if (typeof window !== 'undefined' && safeBoard) {
      // Centering - only if first load (canvasX is 0)
      if (canvasX.get() === 0) {
        const centerX = window.innerWidth / 2;
        const centerY = (window.innerHeight - 64) / 2;
        canvasX.set(centerX);
        canvasY.set(centerY);
      }

      // Track History
      const saved = localStorage.getItem('recent_boards');
      let recent = saved ? JSON.parse(saved) : [];
      
      // Remove if exists
      recent = recent.filter((b: any) => b.id !== safeBoard.id);
      
      // Add to start
      recent.unshift({ id: safeBoard.id, title: safeBoard.title });
      
      // Limit to 10
      localStorage.setItem('recent_boards', JSON.stringify(recent.slice(0, 10)));
    }
  }, [safeBoard, canvasX, canvasY]);

  // Listen for 'pan-to-note' events from ActivityPanel
  useEffect(() => {
    const handlePanToNote = (e: any) => {
      const noteId = e.detail?.noteId;
      if (!noteId) return;

      const note = safeNotes.find((n: any) => n.id === noteId);
      if (note) {
        const screenCenterX = window.innerWidth / 2;
        const screenCenterY = (window.innerHeight - 64) / 2;
        
        canvasX.set(-note.position_x + screenCenterX - 150);
        canvasY.set(-note.position_y + screenCenterY - 150);

        const nextZ = maxZIndex + 1;
        setMaxZIndex(nextZ);
        setNoteZIndices(prev => ({ ...prev, [noteId]: nextZ }));
      }
    };

    window.addEventListener('pan-to-note', handlePanToNote);
    return () => window.removeEventListener('pan-to-note', handlePanToNote);
  }, [safeNotes, maxZIndex, canvasX, canvasY]);

  // --- Find in Board Logic ---
  const [matchedNoteIds, setMatchedNoteIds] = useState<string[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 400);

  useEffect(() => {
    const handleFind = (e: any) => {
      setSearchQuery(e.detail?.query || '');
    };
    window.addEventListener('find-in-board', handleFind);
    return () => window.removeEventListener('find-in-board', handleFind);
  }, []);

  useEffect(() => {
    const fetchMatches = async () => {
      if (!debouncedSearch) {
        setMatchedNoteIds([]);
        setCurrentMatchIndex(0);
        setIsSearching(false);
        window.dispatchEvent(new CustomEvent('find-in-board-results', { detail: { count: 0, current: 0 } }));
        return;
      }

      setIsSearching(true);
      try {
        const response = await api.getNotes(id, { 
          search: debouncedSearch, 
          adminToken: adminToken || undefined,
          paginate: false
        });
        const results = Array.isArray(response) ? response : (response.results || []);
        const matches = results.map((n: any) => n.id);
        
        setMatchedNoteIds(matches);
        setCurrentMatchIndex(0);
        window.dispatchEvent(new CustomEvent('find-in-board-results', { detail: { count: matches.length, current: 0 } }));
        
        if (matches.length > 0) {
          focusOnNote(matches[0]);
        }
      } catch (err) {
        console.error("Server-side find failed", err);
      }
    };
    fetchMatches();
  }, [debouncedSearch, id]);

  useEffect(() => {
    const handleCycle = (e: any) => {
        const direction = e.detail?.direction;
        if (matchedNoteIds.length === 0) return;

        let nextIndex = currentMatchIndex;
        if (direction === 'next') {
            nextIndex = (currentMatchIndex + 1) % matchedNoteIds.length;
        } else {
            nextIndex = (currentMatchIndex - 1 + matchedNoteIds.length) % matchedNoteIds.length;
        }

        setCurrentMatchIndex(nextIndex);
        focusOnNote(matchedNoteIds[nextIndex]);
        window.dispatchEvent(new CustomEvent('find-in-board-results', { detail: { count: matchedNoteIds.length, current: nextIndex } }));
    };

    window.addEventListener('cycle-find-match', handleCycle);
    return () => window.removeEventListener('cycle-find-match', handleCycle);
  }, [matchedNoteIds, currentMatchIndex, maxZIndex, canvasX, canvasY]);

  const focusOnNote = (noteId: string) => {
      const note = safeNotes.find((n: any) => n.id === noteId);
      if (note) {
        const screenCenterX = window.innerWidth / 2;
        const screenCenterY = (window.innerHeight - 64) / 2;
        
        canvasX.set(-note.position_x + screenCenterX - 150);
        canvasY.set(-note.position_y + screenCenterY - 150);
        
        const nextZ = maxZIndex + 1;
        setMaxZIndex(nextZ);
        setNoteZIndices(prev => ({ ...prev, [noteId]: nextZ }));
      }
  };


  // --- Canvas Actions ---
  const handleResetView = () => {
    const centerX = window.innerWidth / 2;
    const centerY = (window.innerHeight - 64) / 2;
    canvasX.set(centerX);
    canvasY.set(centerY);
  };

  const handleEntropy = async () => {
    const promises = safeNotes
      .map((note: any) => {
        if (!note.is_author && !isBoardAdmin) return null;
        const noiseX = (Math.random() - 0.5) * 500;
        const noiseY = (Math.random() - 0.5) * 500;
        return api.updateNote(note.id, {
          position_x: Number(note.position_x) + noiseX,
          position_y: Number(note.position_y) + noiseY
        }, id, adminToken || undefined);
      })
      .filter(p => p !== null);

    await Promise.all(promises);
    refetchNotes();
  };

  const handleReorganize = async () => {
    if (!safeNotes.length) return;
    const sortedNotes = [...safeNotes].sort((a: any, b: any) => (b.upvotes || 0) - (a.upvotes || 0));
    const COLS = Math.ceil(Math.sqrt(sortedNotes.length));
    const SPACING_X = 300;
    const SPACING_Y = 300;
    const gridWidth = (COLS - 1) * SPACING_X;
    
    const promises = sortedNotes
      .map((note: any, index: number) => {
        if (!note.is_author && !isBoardAdmin) return null;
        const col = index % COLS;
        const row = Math.floor(index / COLS);
        const x = (col * SPACING_X) - (gridWidth / 2);
        const y = (row * SPACING_Y);
        return api.updateNote(note.id, { position_x: x, position_y: y }, id, adminToken || undefined);
      })
      .filter(p => p !== null);

    await Promise.all(promises);
    refetchNotes();
    handleResetView();
  };

  const handleInteraction = (noteId: string) => {
    const nextZ = maxZIndex + 1;
    setMaxZIndex(nextZ);
    setNoteZIndices(prev => ({ ...prev, [noteId]: nextZ }));
  };

  const addNote = (x = 0, y = 0) => {
    createNoteMutation.mutate({
      content: "",
      colour: BACKEND_COLOR_MAP[selectedColor],
      position_x: x,
      position_y: y,
    }, {
      onSuccess: (data) => {
        const next = new Set(createdNoteIds);
        next.add(data.id);
        setCreatedNoteIds(next);
        localStorage.setItem(`my_notes_${id}`, JSON.stringify(Array.from(next)));
      }
    });
  };

  const updateNotePosition = (noteId: string, x: number, y: number) => {
    updateNoteMutation.mutate({ id: noteId, position_x: x, position_y: y });
  };

  const updateNoteContent = (noteId: string, content: string) => {
    updateNoteMutation.mutate({ id: noteId, content });
  };

  const toggleAnonymous = (noteId: string) => {
    const note = safeNotes.find((n: any) => n.id === noteId);
    if (note) {
      updateNoteMutation.mutate({ id: noteId, is_anonymous_to_public: !note.is_anonymous_to_public });
    }
  };

  const deleteNote = (noteId: string) => {
    deleteNoteMutation.mutate(noteId);
  };

  const upvoteNote = (noteId: string) => {
    if (isContributionLocked) return;
    upvoteNoteMutation.mutate(noteId);
  };

  /* Actions for Header */
  const handleClaim = async () => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    await api.claimBoard(id, adminToken || undefined);
    refetchBoard();
  };

  const handleTogglePrivacy = async (isPublic: boolean) => {
    updateBoardMutation.mutate({ is_public: isPublic });
  };

  const handleRevokeLink = async () => {
    return api.revokeLink(id, adminToken || undefined);
  };
  
  const handleTitleChange = async (newTitle: string) => {
    updateBoardMutation.mutate({ title: newTitle });
  };

  const handleDelete = async () => {
    await deleteBoardMutation.mutateAsync();
    router.push('/');
  };

  return (
    <div className="relative h-screen w-full bg-grid-dots overflow-hidden selection:bg-ink-primary selection:text-white">
      {/* Board Header (Integrated Ownership UI) */}
      <BoardHeader
        boardId={id}
        boardTitle={safeBoard?.title || "Loading..."}
        isClaimed={safeBoard?.is_claimed || false}
        isAdmin={isBoardAdmin}
        isPublic={safeBoard?.is_public ?? true}
        isAuthenticated={!!user}
        onClaim={handleClaim}
        onTogglePrivacy={handleTogglePrivacy}
        onRevokeLink={handleRevokeLink}
        onTitleChange={handleTitleChange}
        onDelete={handleDelete}
        onEntropy={handleEntropy}
        onReorganize={handleReorganize}
        onResetView={handleResetView}
        autoShowSettings={showAutoSettings || undefined}
        onSettingsClose={() => setShowAutoSettings(null)}
        isLocked={isManagementLocked}
        invites={safeBoard?.invites || []}
        onRefreshInvites={refetchBoard}
      />

      {/* Main Canvas Area */}
      <main className="relative w-full h-full pt-16">
        <BoardCanvas 
          x={canvasX} 
          y={canvasY} 
          onDoubleClick={(x, y) => {
            if (isContributionLocked) {
              setIsAuthOpen(true);
              return;
            }
            addNote(x, y);
          }}
          originElement={
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               className="text-center opacity-40 select-none"
             >
               <div className="w-2 h-2 bg-ink-primary/10 rounded-full mx-auto mb-2" />
               <p className="text-[10px] text-ink-tertiary uppercase tracking-[0.3em] font-medium italic">Workspace Origin</p>
             </motion.div>
          }
        >
          <AnimatePresence mode="popLayout">
            {(isBoardLoading || isNotesLoading) && !forceRender ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-4"
                >
                  <div className="w-8 h-8 border-2 border-ink-primary/10 border-t-ink-primary animate-spin" />
                  <p className="text-[10px] uppercase tracking-[0.2em] text-ink-tertiary">Restoring Workspace...</p>
                </motion.div>
              </div>
            ) : (
              safeNotes.map((note: any) => {
                return (
                  <Note
                    key={note.id}
                    id={note.id}
                    content={note.content}
                    color={INV_COLOR_MAP[note.colour] || "almond"}
                    initialX={note.position_x}
                    initialY={note.position_y}
                    upvotes={note.upvotes}
                    isUpvoted={note.is_upvoted}
                    zIndex={noteZIndices[note.id] || 1}
                    onPositionChange={updateNotePosition}
                    onUpvote={upvoteNote}
                    onContentChange={updateNoteContent}
                    onDelete={deleteNote}
                    onInteraction={handleInteraction}
                    // Only authors can edit/delete their notes
                    // Admins can only move notes (drag)
                    isEditable={note.is_author}
                    isAuthor={note.is_author}
                    isOwner={note.is_author}
                    // Locked: Management status, only affects title/settings.
                    isLocked={isManagementLocked && !isBoardAdmin && !note.is_author}
                    isBoardAdmin={isBoardAdmin}
                    isAnonymous={note.is_anonymous_to_public ?? true}
                    authorLabel={note.author_label}
                    onToggleAnonymous={toggleAnonymous}
                    // Search Dimming & Visual Focus
                    isDimmed={isSearching && !matchedNoteIds.includes(note.id)}
                  />
                );
              })
            )}
          </AnimatePresence>
        </BoardCanvas>

        {/* Workspace Disrupted Overlay (404/Deleted) */}
        {isBoardNotFound && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 bg-canvas/60 backdrop-blur-xl flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full max-w-sm bg-white shadow-tactile border border-ink-primary/5 p-12 text-center rounded-sm relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-[2px] bg-red-400/20" />
              
              <div className="relative mb-8">
                 <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto border border-red-100">
                   <motion.div
                     animate={{ rotate: [0, 10, -10, 0] }}
                     transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                   >
                     <Layers className="w-8 h-8 text-red-500 opacity-60" />
                   </motion.div>
                 </div>
              </div>

              <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-ink-primary mb-3">
                {isBoardDeleted ? 'Workspace Dissolved' : 'Workspace Disrupted'}
              </h2>
              <p className="text-xs text-ink-tertiary leading-relaxed mb-8 max-w-[200px] mx-auto italic font-serif">
                {isBoardDeleted 
                  ? '"The curator has dissolved this space. All notes have returned to the void."'
                  : '"The signal was lost in the void. We couldn\'t reconstruct your workspace at this time."'
                }
              </p>
              
              {isBoardDeleted ? (
                <Link 
                  href="/"
                  className="w-full py-4 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:shadow-floating transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  Return to Orbit
                </Link>
              ) : (
                <button 
                  onClick={() => { 
                    if (typeof window !== 'undefined') {
                      window.location.reload();
                    } else {
                      refetchBoard(); 
                      refetchNotes(); 
                    }
                  }}
                  className="w-full py-4 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:shadow-floating transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  Reconnect Orbit
                </button>
              )}
            </motion.div>
          </motion.div>
        )}

        {/* Restricted Zone Overlay (403/Private) */}
        {isPrivateAccess && !isBoardNotFound && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 bg-canvas/60 backdrop-blur-3xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.98, y: 10, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
              className="w-full max-w-sm bg-white shadow-floating border border-ink-primary/5 p-12 text-center rounded-sm relative"
            >
              <div className="w-20 h-20 bg-ink-primary/5 rounded-full flex items-center justify-center mx-auto mb-10 relative">
                <motion.div
                  initial={{ rotate: -10 }}
                  animate={{ rotate: 10 }}
                  transition={{ repeat: Infinity, repeatType: "mirror", duration: 3, ease: "easeInOut" }}
                >
                   <Lock className="w-10 h-10 text-ink-primary" />
                </motion.div>
                <div className="absolute inset-[-4px] border border-ink-primary/10 rounded-full animate-pulse" />
              </div>

              <h2 className="text-[10px] font-bold text-ink-tertiary uppercase tracking-[0.4em] mb-4">RESTRICTED ZONE</h2>
              <h1 className="text-2xl font-bold text-ink-primary mb-4 tracking-tight">Private Workspace</h1>
              
              <p className="text-xs text-ink-tertiary mb-10 leading-relaxed font-serif italic max-w-[240px] mx-auto">
                "This space is reserved for specific minds. Only the curator holds the key to these notes."
              </p>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleRequestEntry}
                  disabled={requestStatus === 'LOADING' || requestStatus === 'SUCCESS'}
                  className="h-14 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:shadow-floating transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {requestStatus === 'LOADING' ? 'Sending Request...' : 
                   requestStatus === 'SUCCESS' ? 'Request Sent' : 
                   requestStatus === 'ERROR' ? 'Try Again' : 
                   !user ? 'Sign in to Request' : 'Request Entry'}
                </button>
                <Link 
                  href="/" 
                  className="h-14 border border-ink-primary/10 text-ink-primary text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm flex items-center justify-center hover:bg-ink-primary/5 transition-all group"
                >
                  Return home
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </main>

      {/* Floating Action Menu (Quick Creation) */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-40">
        <div className="flex items-center gap-2 p-1.5 bg-ink-primary shadow-floating border-[0.5px] border-white/10 rounded-sm">
          <button 
            onClick={() => {
              if (isContributionLocked) {
                setIsAuthOpen(true);
                return;
              }
              addNote(0, 0);
            }}
            className={`h-10 px-4 text-xs font-bold text-white hover:bg-white/10 transition-colors uppercase tracking-widest flex items-center gap-2 ${
              isContributionLocked ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Plus className="w-3 h-3" />
            {isContributionLocked ? 'Restricted' : 'Add Note'}
          </button>
          <div className="w-px h-6 bg-white/20 mx-1" />
          <div className="flex gap-2 px-1">
            {(["almond", "clay", "sage", "sky", "pearl"] as const).map((color) => {
              return (
                <motion.button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  whileHover={{ 
                    scale: 1.2, 
                    boxShadow: "0 0 20px rgba(255,255,255,0.2)",
                    zIndex: 10 
                  }}
                  whileTap={{ scale: 0.9 }}
                  className={`
                    relative w-6 h-6 rounded-full 
                    border-2 transition-colors duration-300
                    ${selectedColor === color ? 'border-white ring-2 ring-white/30' : 'border-white/10 hover:border-white/40'}
                  `}
                  style={{ backgroundColor: NOTE_COLORS[color] }}
                  title={color}
                >
                  {selectedColor === color && (
                    <motion.div 
                      layoutId="color-active"
                      className="absolute inset-[-4px] border border-white/20 rounded-full"
                      transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <AuthOverlay 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        defaultMode={authMode}
      />
    </div>
  );
}
