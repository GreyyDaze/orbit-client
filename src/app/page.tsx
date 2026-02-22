"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, ArrowRight, Loader2, Search, Clock, Orbit, LogIn, User as UserIcon, LogOut, LayoutGrid, Activity, Zap, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { AuthOverlay } from "@/components/auth/AuthOverlay";
import ProfileModal from "@/components/auth/ProfileModal";
import ActivityPanel from "@/components/board/ActivityPanel";

import { useDebounce } from "@/hooks/useDebounce";
import { useGhostProfile } from "@/hooks/useGhostProfile";
import { toast } from "sonner";

export default function LandingPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { data: profile } = useGhostProfile();
  const [isCreating, setIsCreating] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showProfile, setShowProfile] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [publicBoards, setPublicBoards] = useState<any[]>([]);
  const [recentBoards, setRecentBoards] = useState<any[]>([]);
  const [isLoadingBoards, setIsLoadingBoards] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === 'true') {
        setIsAuthOpen(true);
      }
    }
  }, []);

  // Fetch Public Boards Preview
  useEffect(() => {
    const fetchBoards = async () => {
      setIsLoadingBoards(true);
      try {
        const params = new URLSearchParams();
        if (debouncedSearch) params.append('search', debouncedSearch);
        params.append('limit', '4');
        params.append('sort', 'popular'); // Show popular on landing
        
        const data = await api.getDiscoveryBoards(params.toString());
        setPublicBoards(data.results || []);
      } catch (err) {
        console.error("Failed to fetch public boards:", err);
      } finally {
        setIsLoadingBoards(false);
      }
    };

    fetchBoards();
  }, [debouncedSearch]);

  // Load Recent Boards from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('recent_boards');
    if (saved) {
      try {
        setRecentBoards(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load recent boards");
      }
    }
  }, []);

  const handleCreateBoard = async () => {
    try {
      setIsCreating(true);
      const data = await api.createBoard({ title: "New Workspace" });
      const board = data.board;
      const token = data.secret_admin_token;
      
      // Store admin token immediately so we can edit it right away
      if (token) {
        localStorage.setItem(`admin_token_${board.id}`, token);
        // Add 'new=true' to trigger the onboarding modal
        router.push(`/board/${board.id}?admin=${token}&new=true`);
      } else {
        router.push(`/board/${board.id}?new=true`);
      }

    } catch (err: any) {
      if (err.code === 'limit_reached') {
        toast.error("Free Tier Limit Reached", {
          description: "You can only maintain 2 active boards. Upgrade to Pro for unlimited workspaces.",
          action: {
            label: "Upgrade",
            onClick: () => router.push('/pricing')
          }
        });
      } else {
        toast.error("Failed to initiate board. Protocol error.");
      }
      console.error("Failed to create board:", err);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full bg-grid-dots selection:bg-ink-primary selection:text-white pb-24">
      {/* Landing Header */}
      <header className="fixed top-0 left-0 w-full h-16 border-b-[0.5px] border-ink-primary/5 bg-canvas/80 backdrop-blur-md z-40 flex items-center justify-between px-6 md:px-12">
        <Link href="/" className="flex items-center gap-2 cursor-pointer">
          <Orbit className="w-5 h-5 text-ink-primary" />
          <span className="text-sm font-bold uppercase tracking-[0.2em] text-ink-primary">Orbit</span>
          <div className="h-4 w-[0.5px] bg-ink-primary/10 ml-2" />
        </Link>

        <div className="flex items-center gap-4">
          <Link href="/discover" className="text-[10px] font-bold uppercase tracking-widest text-ink-secondary hover:text-ink-primary transition-all flex items-center gap-2 text-nowrap">
            <Search className="w-3 h-3" />
            Discover
          </Link>

          {!profile?.is_pro ? (
            <Link href="/pricing" className="text-[10px] font-bold uppercase tracking-widest text-amber-600 hover:text-amber-700 transition-all flex items-center gap-2 group text-nowrap">
              <Zap className="w-3 h-3 fill-amber-600 group-hover:scale-110 transition-transform" />
              Upgrade
            </Link>
          ) : (
            <div className="px-2 py-0.5 bg-ink-primary text-white text-[8px] font-bold uppercase tracking-widest rounded-full flex items-center gap-1">
              <Star className="w-2.5 h-2.5 fill-white" />
              Pro
            </div>
          )}
          
          {user ? (
            <div className="flex items-center gap-3">
              <Link href="/dashboard" className="text-[10px] font-bold uppercase tracking-widest text-ink-secondary hover:text-ink-primary transition-all flex items-center gap-2">
                <LayoutGrid className="w-3 h-3" />
                Dashboard
              </Link>
              
              <div className="h-4 w-[0.5px] bg-ink-primary/10 mx-1" />

              {/* Profile Trigger */}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowProfile(true)}
                className="w-8 h-8 rounded-full bg-linear-to-br from-stone-100 to-stone-200 border border-stone-300 flex items-center justify-center text-stone-600 hover:ring-2 ring-stone-200 transition-all font-bold text-xs cursor-pointer"
                title="Account Settings"
              >
                <UserIcon className="w-4 h-4" />
              </motion.button>

              {/* Activity Trigger */}
              <button
                onClick={() => setShowActivity(true)}
                className="p-2 text-ink-secondary hover:text-ink-primary hover:bg-ink-primary/5 rounded-sm transition-colors cursor-pointer"
                title="My Activity"
              >
                <Activity className="w-5 h-5" />
              </button>

              <div className="h-4 w-[0.5px] bg-ink-primary/10 ml-1" />
              
              <button 
                onClick={logout} 
                className="p-2 text-ink-tertiary hover:text-ink-primary transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => { setAuthMode('login'); setIsAuthOpen(true); }}
                className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-ink-secondary hover:text-ink-primary transition-all cursor-pointer"
              >
                Sign In
              </button>
              <button 
                onClick={() => { setAuthMode('register'); setIsAuthOpen(true); }}
                className="px-4 py-2 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-ink-secondary transition-all cursor-pointer"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Architectural Hero */}
      <section className="relative pt-48 pb-32 px-6 md:px-12 max-w-[1920px] mx-auto overflow-hidden">
        {/* Background Structural Grid Anchors */}
        <div className="absolute top-0 left-12 w-px h-full bg-grid/30 hidden lg:block" />
        <div className="absolute top-48 left-0 w-full h-px bg-grid/30 hidden lg:block" />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 relative">
          <div className="lg:col-span-8 space-y-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="flex items-center gap-3 text-ink-tertiary"
            >
              <div className="w-12 h-px bg-ink-tertiary" />
              <span className="text-[10px] font-bold uppercase tracking-[0.5em]">Orbit Protocol v1.4</span>
            </motion.div>

            <div className="space-y-8">
              <motion.h1 
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: [0.23, 1, 0.32, 1], delay: 0.1 }}
                className="text-7xl md:text-9xl font-medium tracking-tight text-ink-primary leading-[0.85] text-balance"
              >
                Honesty Over <br />
                <span className="text-ink-tertiary font-serif italic">Hierarchy.</span>
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: [0.23, 1, 0.32, 1], delay: 0.2 }}
                className="max-w-xl text-xl md:text-2xl text-ink-secondary leading-relaxed font-medium italic opacity-80"
              >
                A spatial feedback engine for teams that value the clarity of unfiltered dialogue.
              </motion.p>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.23, 1, 0.32, 1], delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center gap-4"
            >
              <button
                onClick={handleCreateBoard}
                disabled={isCreating}
                className="h-16 px-10 bg-ink-primary text-white flex items-center gap-4 hover:bg-ink-secondary active:scale-[0.98] transition-all disabled:opacity-50 text-[10px] font-bold uppercase tracking-[0.3em] rounded-sm group shadow-tactile cursor-pointer"
              >
                {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />}
                Initiate Board
              </button>

              <Link href="/discover">
                <button className="h-16 px-10 bg-white text-ink-primary border border-grid flex items-center gap-4 hover:border-ink-primary/30 active:scale-[0.98] transition-all text-[10px] font-bold uppercase tracking-[0.3em] rounded-sm shadow-tactile group">
                  <LayoutGrid className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-opacity" />
                  Explore Galaxy
                </button>
              </Link>
            </motion.div>
          </div>

          <div className="lg:col-span-4 relative hidden lg:flex items-end justify-end pb-12">
            <motion.div
              initial={{ rotate: 5, y: 40, opacity: 0 }}
              animate={{ rotate: -2, y: 0, opacity: 1 }}
              transition={{ duration: 1.5, ease: [0.23, 1, 0.32, 1], delay: 0.4 }}
              className="w-full aspect-square max-w-[320px] bg-canvas border border-grid p-10 shadow-floating relative group overflow-hidden"
            >
              {/* Decorative Drafting Lines */}
              <div className="absolute top-0 right-0 w-16 h-16 border-r border-t border-ink-primary opacity-10 group-hover:opacity-30 transition-opacity" />
              <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-ink-primary/20 to-transparent translate-x-full group-hover:translate-x-0 transition-transform duration-1000" />
              
              <div className="space-y-6 relative z-10">
                <div className="w-10 h-10 rounded-full border border-ink-primary/10 flex items-center justify-center">
                  <Orbit className="w-5 h-5 text-ink-primary/40" />
                </div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.4em] text-ink-tertiary">Architect's Note</h4>
                <p className="text-lg font-medium text-ink-secondary leading-snug italic">
                  "Truth is not found in the center; it is found in the spaces between hierarchies."
                </p>
                <div className="h-0.5 w-12 bg-ink-primary/10" />
              </div>
            </motion.div>
            
            {/* Visual Depth Element */}
            <div className="absolute top-0 right-12 w-32 h-32 bg-ink-primary/5 rounded-full blur-3xl" />
          </div>
        </div>
      </section>

      {/* Discovery Sections */}
      <section className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 mt-12">
        {/* Public Gallery */}
        <div className="lg:col-span-8 space-y-8">
          <div className="flex items-center justify-between border-b border-ink-primary/5 pb-4">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-ink-tertiary">Public Gallery</h2>
            {isLoadingBoards && <Loader2 className="w-3 h-3 animate-spin text-ink-tertiary" />}
            <Link href="/discover" className="text-[10px] font-bold uppercase tracking-widest text-ink-secondary hover:text-ink-primary flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {publicBoards.map((board: any) => (
                <motion.div
                  key={board.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group relative bg-white shadow-tactile border border-ink-primary/5 p-8 rounded-sm hover:border-ink-primary/20 transition-all cursor-pointer"
                  onClick={() => router.push(`/board/${board.id}`)}
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-10 h-10 bg-ink-primary/5 rounded-full flex items-center justify-center group-hover:bg-ink-primary group-hover:text-white transition-colors">
                      <ArrowRight className="w-4 h-4 -rotate-45" />
                    </div>
                    <span className="text-[10px] font-bold text-ink-tertiary uppercase tracking-widest">
                      {board.note_count || board.notes?.length || 0} Notes
                    </span>
                  </div>
                  <h3 className="text-xl font-medium text-ink-primary mb-2 group-hover:translate-x-1 transition-transform">{board.title}</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-ink-primary/10 flex items-center justify-center">
                      <UserIcon className="w-2 h-2 text-ink-secondary" />
                    </div>
                    <span className="text-[10px] text-ink-tertiary uppercase tracking-widest">
                      {board.owner?.username || "Anonymous"}
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {!isLoadingBoards && publicBoards.length === 0 && (
              <div className="col-span-full py-20 text-center border-2 border-dashed border-ink-primary/5 rounded-sm">
                <p className="text-sm text-ink-tertiary font-medium">No public boards found.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: History & Activity */}
        <div className="lg:col-span-4 space-y-12">
          {/* Recent History */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-ink-primary/5 pb-4">
              <Clock className="w-3.5 h-3.5 text-ink-tertiary" />
              <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-ink-tertiary">Recently Viewed</h2>
            </div>
            
            <div className="space-y-3">
              {recentBoards.length > 0 ? (
                recentBoards.slice(0, 5).map((board: any) => (
                  <Link 
                    key={board.id}
                    href={`/board/${board.id}`}
                    className="flex items-center justify-between p-4 bg-ink-primary/5 hover:bg-ink-primary/10 transition-colors rounded-sm group"
                  >
                    <span className="text-xs font-bold text-ink-primary uppercase tracking-wide truncate pr-4">{board.title}</span>
                    <ArrowRight className="w-3 h-3 text-ink-tertiary group-hover:text-ink-primary transition-colors" />
                  </Link>
                ))
              ) : (
                <p className="text-[10px] text-ink-tertiary leading-relaxed italic">
                  No history yet. Start by creating or joining a board.
                </p>
              )}
            </div>
          </div>

          {/* Guidelines */}
          <div className="p-8 bg-ink-primary text-white rounded-sm">
             <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] mb-4 opacity-60">Architect's Note</h4>
             <p className="text-sm font-medium leading-relaxed italic">
               "This workspace is designed for truth. Every note is a brick in the wall of better collaboration."
             </p>
          </div>
        </div>
      </section>

      <AuthOverlay 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        defaultMode={authMode}
      />

      <ProfileModal 
        isOpen={showProfile} 
        onClose={() => setShowProfile(false)} 
      />
      
      <ActivityPanel
        isOpen={showActivity}
        onClose={() => setShowActivity(false)}
      />
    </main>
  );
}
