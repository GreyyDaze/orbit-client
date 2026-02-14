'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, MessageSquare, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

// Simple debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}

interface ActivityPanelProps {
  isOpen: boolean;
  onClose: () => void;
  boardId?: string;
}

export default function ActivityPanel({ isOpen, onClose, boardId }: ActivityPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'created' | 'upvoted'>('created');
  const [notes, setNotes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    if (isOpen) {
      fetchActivity();
    }
  }, [isOpen, activeTab, debouncedSearch, boardId]);

  const fetchActivity = async () => {
    setIsLoading(true);
    setNotes([]);
    try {
      const fetchFn = activeTab === 'created' ? api.getCreatedNotes : api.getUpvotedNotes;
      const response = await fetchFn(debouncedSearch, true, boardId);
      if (response && response.results) {
        setNotes(response.results);
      }
    } catch (e) {
      console.error('Failed to fetch activity', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink-primary/20 backdrop-blur-sm z-50"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 h-full w-full max-w-md bg-canvas border-l border-grid shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-grid bg-canvas/90 backdrop-blur-md">
              <div>
                <h2 className="text-xl font-bold text-ink-primary">
                  {boardId ? 'Workspace Activity' : 'Global Activity'}
                </h2>
                <p className="text-xs text-ink-secondary mt-1">
                  {boardId ? 'Contributions on this board' : 'Track your contributions across Orbit'}
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-ink-primary/5 rounded-full transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5 text-ink-tertiary" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-grid bg-canvas/50">
              <div className="relative">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-tertiary" />
                 <input 
                   type="text"
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   placeholder="Search notes..."
                   className="w-full pl-10 pr-4 py-2 bg-white border border-grid rounded-sm text-sm focus:ring-1 focus:ring-ink-primary/20 outline-none transition-all"
                 />
                 {searchTerm && (
                   <button 
                     onClick={() => setSearchTerm('')}
                     className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-ink-tertiary/10 rounded-full cursor-pointer"
                   >
                     <X className="w-3 h-3 text-ink-tertiary" />
                   </button>
                 )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex p-4 gap-2 border-b border-grid bg-canvas">
              <button
                onClick={() => setActiveTab('created')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                  activeTab === 'created'
                    ? 'bg-ink-primary text-white shadow-sm'
                    : 'bg-grid/30 text-ink-secondary hover:bg-grid/50'
                }`}
              >
                <MessageSquare className="w-3 h-3" />
                Created
              </button>
              <button
                onClick={() => setActiveTab('upvoted')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                  activeTab === 'upvoted'
                    ? 'bg-red-500 text-white shadow-sm'
                    : 'bg-grid/30 text-ink-secondary hover:bg-grid/50'
                }`}
              >
                <Heart className="w-3 h-3" />
                Upvoted
              </button>
            </div>

            {/* Content List */}
            <div className="flex-1 overflow-y-auto premium-scroll p-4 space-y-3 bg-canvas/50">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center h-40 space-y-3">
                  <div className="w-6 h-6 border-2 border-ink-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-ink-tertiary tracking-widest uppercase">Loading...</p>
                </div>
              ) : notes.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center p-6 border border-dashed border-grid rounded-sm opacity-60">
                  <p className="text-sm font-medium text-ink-secondary mb-1">No activity found</p>
                  <p className="text-xs text-ink-tertiary">
                    {boardId 
                      ? (activeTab === 'created' ? "You haven't written any notes on this board." : "You haven't upvoted anything on this board.")
                      : (activeTab === 'created' ? "You haven't written any notes yet." : "You haven't upvoted anything yet.")
                    }
                  </p>
                </div>
              ) : (
                notes.map((note) => (
                  <motion.div
                    key={note.id}
                    layoutId={note.id}
                    onClick={() => {
                        // Check if we are already on this board
                        const currentPath = window.location.pathname;
                        const isSameBoard = currentPath.includes(`/board/${note.board}`);
                        
                        if (isSameBoard) {
                            // Dispatch event to PanZoom (BoardClient)
                            window.dispatchEvent(new CustomEvent('pan-to-note', { detail: { noteId: note.id } }));
                        } else {
                            // Redirect with focus param
                            router.push(`/board/${note.board}?focus=${note.id}`);
                        }
                        onClose();
                    }}
                    className="group bg-white p-4 rounded-sm border border-grid shadow-sm hover:shadow-floating hover:border-ink-primary/20 transition-all cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex justify-between items-start mb-2">
                       <span className="text-[10px] font-mono text-ink-tertiary uppercase tracking-wider">
                         {new Date(note.created_at).toLocaleDateString()}
                       </span>
                       <div className="flex items-center gap-1 text-[10px] text-ink-secondary bg-grid/30 px-1.5 py-0.5 rounded-sm">
                         Board #{note.board.slice(0,4)}
                       </div>
                    </div>
                    
                    <p className="text-sm text-ink-primary font-serif italic mb-3 line-clamp-3 leading-relaxed">
                      "{note.content || 'Empty note...'}"
                    </p>
                    
                    <div className="flex items-center gap-4 text-xs text-ink-secondary border-t border-grid pt-2 mt-2">
                        <span className="flex items-center gap-1.5 group-hover:text-red-500 transition-colors">
                            <Heart className={`w-3 h-3 ${activeTab === 'upvoted' ? 'fill-red-500 text-red-500' : ''}`} />
                            {note.upvotes}
                        </span>
                        {note.is_anonymous_to_public === false && (
                            <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 rounded-full">ADMIN</span>
                        )}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
