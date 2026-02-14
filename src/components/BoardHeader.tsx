'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Share2, Settings, Lock, Globe, 
  MapPin, Check, Link as LinkIcon, User as UserIcon, Activity, Search, ChevronUp, ChevronDown, X,
  RefreshCw
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import Link from 'next/link';
import BoardClaimButton from './BoardClaimButton';
import BoardSettingsModal from './BoardSettingsModal';
import ProfileModal from './auth/ProfileModal';
import ActivityPanel from './board/ActivityPanel';
import { toast } from 'sonner';

interface BoardHeaderProps {
  boardId: string;
  boardTitle: string;
  isClaimed: boolean;
  isAdmin: boolean;
  isPublic: boolean;
  isAuthenticated: boolean;
  onClaim: () => Promise<void>;
  onTogglePrivacy: (isPublic: boolean) => Promise<void>;
  onRevokeLink: () => Promise<{ newAdminToken: string }>;
  onTitleChange: (newTitle: string) => Promise<void>;
  onDelete: () => Promise<void>;
  
  // Canvas Controls passed to settings
  onEntropy: () => void;
  onReorganize: () => void;
  onResetView: () => void;
  
  autoShowSettings?: string;
  isLocked?: boolean;
  onSettingsClose?: () => void;
  invites?: Array<{ email: string; invited_at: string }>;
  onRefreshInvites?: () => void;
}

export default function BoardHeader({
  boardId,
  boardTitle,
  isClaimed,
  isAdmin,
  isPublic,
  isAuthenticated,
  onClaim,
  onTogglePrivacy,
  onRevokeLink,
  onTitleChange,
  onEntropy,
  onReorganize,
  onResetView,
  onDelete,
  autoShowSettings,
  isLocked,
  onSettingsClose,
  invites,
  onRefreshInvites
}: BoardHeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(boardTitle);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  
  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [currentMatch, setCurrentMatch] = useState(0);
  
  // Debounce search to prevent spatial jittering on canvas
  const debouncedQuery = useDebounce(searchQuery, 300);

  useEffect(() => {
    // Dispatch query to BoardPageClient
    if (isSearchOpen) {
       window.dispatchEvent(new CustomEvent('find-in-board', { detail: { query: debouncedQuery } }));
    } else {
       window.dispatchEvent(new CustomEvent('find-in-board', { detail: { query: '' } }));
       setSearchQuery('');
    }
  }, [debouncedQuery, isSearchOpen]);

  // Listen for results count
  useEffect(() => {
    const handleResults = (e: any) => {
       setMatchCount(e.detail.count);
       setCurrentMatch(e.detail.current);
    };
    window.addEventListener('find-in-board-results', handleResults);
    return () => window.removeEventListener('find-in-board-results', handleResults);
  }, []);

  const cycleMatch = (direction: 'next' | 'prev') => {
     window.dispatchEvent(new CustomEvent('cycle-find-match', { detail: { direction } }));
  };

  // Auto-open settings if token is provided (First time land on new board)
  useEffect(() => {
    if (autoShowSettings && isAdmin) {
      setShowSettings(true);
    }
  }, [autoShowSettings, isAdmin]);

  // Sync title prop
  if (boardTitle !== title && !isEditing) setTitle(boardTitle);

  const [isSavingTitle, setIsSavingTitle] = useState(false);

  const handleTitleSave = async () => {
    if (isSavingTitle) return;
    if (title.trim() && title !== boardTitle) {
      setIsSavingTitle(true);
      try {
        await onTitleChange(title.trim());
      } finally {
        setIsSavingTitle(false);
      }
    }
    setIsEditing(false);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleSave();
    } else if (e.key === 'Escape') {
      setTitle(boardTitle);
      setIsEditing(false);
    }
  };

  const copyShareLink = () => {
    if (typeof window !== 'undefined') {
      const url = window.location.href.split('?')[0]; // Clean URL
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success('Share link copied to clipboard');
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed top-0 left-0 right-0 z-40 bg-canvas/80 backdrop-blur-md border-b border-grid h-16"
      >
        <div className="max-w-[1920px] mx-auto px-6 h-full flex items-center justify-between">
          {/* Left: Home & Title */}
          <div className="flex items-center gap-4">
            <Link 
              href="/"
              className="p-2 -ml-2 text-ink-tertiary hover:text-ink-primary hover:bg-grid/50 rounded-sm transition-colors cursor-pointer"
            >
              <Home className="w-5 h-5" />
            </Link>

            <div className="h-6 w-px bg-grid" /> {/* Divider */}

            <div className="flex items-center gap-3">
              {isEditing ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleTitleSave}
                    onKeyDown={handleTitleKeyDown}
                    autoFocus
                    className="text-lg font-bold text-ink-primary bg-ink-primary/5 px-2 py-0.5 rounded-sm outline-none min-w-[200px]"
                  />
                  <button 
                    onMouseDown={(e) => e.preventDefault()} // Prevent blur from firing before click
                    onClick={handleTitleSave}
                    disabled={isSavingTitle}
                    className="p-1 hover:bg-green-100 text-green-600 rounded-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingTitle ? <RefreshCw className="w-4 h-4 animate-spin text-ink-tertiary" /> : <Check className="w-4 h-4" />}
                  </button>
                </div>
              ) : (
                <h1
                  onClick={() => isAdmin && !isLocked && setIsEditing(true)}
                  className={`text-lg font-bold text-ink-primary ${
                    isAdmin && !isLocked ? 'cursor-pointer hover:text-ink-secondary' : ''
                  } truncate max-w-[300px] transition-colors`}
                  title={isAdmin && !isLocked ? "Rename Board" : ""}
                >
                  {boardTitle}
                </h1>
              )}

              {/* Badges */}
              <div className="flex items-center gap-2">
                 <div 
                   className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] uppercase font-bold tracking-wider ${
                     isPublic 
                       ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs' 
                       : 'bg-stone-100 text-stone-600 border-stone-200'
                   }`}
                 >
                   {isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                   {isPublic ? 'Public' : 'Private'}
                 </div>
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {/* Share / Copy Link */}
            <button
              onClick={copyShareLink}
              className="flex items-center gap-2 px-3 py-1.5 rounded-sm text-sm font-medium text-ink-secondary hover:bg-grid hover:text-ink-primary transition-all cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-green-600" /> : <LinkIcon className="w-4 h-4" />}
              <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Share'}</span>
            </button>

            {/* Claim UI (if applicable) */}
            <BoardClaimButton
              boardId={boardId}
              isAuthenticated={isAuthenticated}
              isClaimed={isClaimed}
              isAdmin={isAdmin}
              onClaim={onClaim}
            />

            {/* Settings Trigger */}

            {isAdmin && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowSettings(true)}
                className="p-2 text-ink-secondary hover:text-ink-primary hover:bg-grid rounded-sm transition-colors cursor-pointer"
                title="Board Settings"
              >
                <Settings className="w-5 h-5" />
              </motion.button>
            )}

            {/* Profile / User */}
            {isAuthenticated && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowProfile(true)}
                className="ml-1 w-8 h-8 rounded-full bg-linear-to-br from-stone-100 to-stone-200 border border-stone-300 flex items-center justify-center text-stone-600 hover:ring-2 ring-stone-200 transition-all font-bold text-xs cursor-pointer"
                title="Account Settings"
              >
                <UserIcon className="w-4 h-4" />
              </motion.button>
            )}
            
            <button
               onClick={() => setIsSearchOpen(!isSearchOpen)}
               className={`p-2 rounded-sm transition-colors cursor-pointer ${isSearchOpen ? 'bg-ink-primary text-white' : 'text-ink-secondary hover:bg-grid hover:text-ink-primary'}`}
               title="Find Query"
            >
               <Search className="w-5 h-5" />
            </button>
            <button
               onClick={() => setShowActivity(true)}
               className="ml-1 p-2 text-ink-secondary hover:text-ink-primary hover:bg-grid rounded-sm transition-colors cursor-pointer"
               title="My Activity"
            >
               <Activity className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Bar Expansion */}
        <AnimatePresence>
          {isSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-canvas border-b border-grid overflow-hidden"
            >
              <div className="max-w-[1920px] mx-auto px-6 py-3 flex items-center justify-between gap-4">
                 <div className="flex items-center gap-2 flex-1 max-w-md">
                   <Search className="w-4 h-4 text-ink-tertiary" />
                   <input
                     autoFocus
                     type="text"
                     placeholder="Find in board..."
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     className="bg-transparent border-none outline-none text-sm text-ink-primary w-full placeholder:text-ink-tertiary font-medium"
                   />
                 </div>
                 
                 <div className="flex items-center gap-3">
                    <span className="text-[10px] uppercase font-bold text-ink-tertiary tracking-widest">
                       {matchCount > 0 ? `${currentMatch + 1} of ${matchCount}` : 'No matches'}
                    </span>
                    <div className="flex items-center gap-1 border-l border-grid pl-3">
                       <button 
                         onClick={() => cycleMatch('prev')}
                         disabled={matchCount === 0}
                         className="p-1 hover:bg-grid rounded-sm disabled:opacity-30 cursor-pointer"
                       >
                         <ChevronUp className="w-4 h-4 text-ink-secondary" />
                       </button>
                       <button 
                         onClick={() => cycleMatch('next')}
                         disabled={matchCount === 0}
                         className="p-1 hover:bg-grid rounded-sm disabled:opacity-30 cursor-pointer"
                       >
                         <ChevronDown className="w-4 h-4 text-ink-secondary" />
                       </button>
                    </div>
                    <button 
                       onClick={() => setIsSearchOpen(false)}
                       className="p-1 hover:bg-red-50 text-ink-tertiary hover:text-red-500 rounded-sm ml-2 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                 </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Settings Modal */}
      <BoardSettingsModal
        isOpen={showSettings}
        onClose={() => {
          setShowSettings(false);
          onSettingsClose?.();
        }}
        boardId={boardId}
        isPublic={isPublic}
        onTogglePrivacy={onTogglePrivacy}
        onRevokeLink={onRevokeLink}
        onEntropy={onEntropy}
        onReorganize={onReorganize}
        onResetView={onResetView}
        onDelete={onDelete}
        isAuthenticated={isAuthenticated}
        onLoginRequired={onClaim}
        initialToken={autoShowSettings}
        invites={invites}
        onRefreshInvites={onRefreshInvites}
      />

      <ProfileModal 
        isOpen={showProfile} 
        onClose={() => setShowProfile(false)} 
      />
      
      <ActivityPanel
        isOpen={showActivity}
        onClose={() => setShowActivity(false)}
        boardId={boardId}
      />
    </>
  );
}

