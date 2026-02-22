'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useGhostIdentity } from '@/hooks/useGhostIdentity';
import DiscoveryCard from '@/components/DiscoveryCard';
import { Orbit, Plus, LayoutGrid, Clock, Users, Shield, ArrowRight, Loader2, Zap, Star } from 'lucide-react';
import Link from 'next/link';
import { useGhostProfile } from '@/hooks/useGhostProfile';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface Board {
  id: string;
  title: string;
  noteCount: number;
  totalUpvotes: number;
  createdAt: string;
  isClaimed: boolean;
  isPublic: boolean;
}

export default function DashboardPage() {
  const router = useRouter();
  const { ghostId } = useGhostIdentity();
  const { data: profile } = useGhostProfile();
  const [activeTab, setActiveTab] = useState<'owned' | 'invited' | 'history'>('owned');
  
  const [boards, setBoards] = useState<Board[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      router.push('/');
      return;
    }
    setIsAuthenticated(true);
    fetchData();
  }, [activeTab, router]);

  const fetchData = async () => {
    setIsLoading(true);
    setBoards([]);
    
    try {
      const token = localStorage.getItem('access_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (ghostId) headers['X-Ghost-ID'] = ghostId;

      let endpoint = '';
      switch (activeTab) {
        case 'owned':
          endpoint = '/api/v1/workspace/boards/my-boards/';
          break;
        case 'invited':
          endpoint = '/api/v1/workspace/boards/invited/';
          break;
        case 'history':
          endpoint = '/api/v1/workspace/boards/history/';
          break;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, { headers });
      const data = await response.json();
      
      const mappedBoards: Board[] = (data.results || []).map((b: any) => ({
        id: b.id,
        title: b.title,
        noteCount: b.note_count || 0,
        totalUpvotes: b.total_upvotes || 0,
        createdAt: b.created_at,
        isClaimed: b.is_claimed,
        isPublic: b.is_public
      }));
      setBoards(mappedBoards);

    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-canvas selection:bg-ink-primary selection:text-white bg-grid-dots">
      {/* Precision Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed top-0 left-0 right-0 z-40 bg-canvas/90 backdrop-blur-sm border-b border-grid h-16"
      >
        <div className="max-w-[1920px] mx-auto px-6 md:px-12 h-full flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <Orbit className="w-5 h-5 text-ink-primary group-hover:rotate-180 transition-transform duration-700" />
            <span className="text-sm font-bold uppercase tracking-[0.3em] text-ink-primary">Orbit</span>
          </Link>
          
          <div className="flex items-center gap-8">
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
            <Link href="/discover" className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer">
              Public Gallery
            </Link>
            <div className="h-4 w-px bg-grid" />
            <button 
              onClick={async () => {
                try {
                  const data = await api.createBoard({ title: "New Workspace" });
                  router.push(`/board/${data.board.id}?admin=${data.secret_admin_token}&new=true`);
                } catch (err: any) {
                  if (err.code === 'limit_reached') {
                    toast.error("Free Tier Limit Reached", {
                      description: "Upgrade to Pro for unlimited workspaces.",
                      action: { label: "Upgrade", onClick: () => router.push('/pricing') }
                    });
                  } else {
                    toast.error("Failed to initiate board.");
                  }
                }
              }}
              className="px-4 py-2 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:bg-ink-secondary transition-all cursor-pointer"
            >
              Launch Board
            </button>
          </div>
        </div>
      </motion.header>

      <main className="relative pt-32 pb-40 px-6 md:px-12 max-w-[1920px] mx-auto">
        {/* Asymmetric Command Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-32 items-end">
          <div className="lg:col-span-8 space-y-8">
             <motion.div
               initial={{ opacity: 0, x: -10 }}
               animate={{ opacity: 1, x: 0 }}
               className="flex items-center gap-3 text-ink-tertiary"
             >
                <div className="w-8 h-px bg-ink-tertiary" />
                <span className="text-[10px] font-bold uppercase tracking-[0.4em]">Personal Control</span>
             </motion.div>
             
             <motion.h1 
               initial={{ opacity: 0, y: 30 }}
               animate={{ opacity: 1, y: 0 }}
               className="text-7xl md:text-9xl font-medium tracking-tighter text-ink-primary leading-[0.85]"
             >
               Workspace <br />
               <span className="text-ink-tertiary font-serif italic">Command.</span>
             </motion.h1>
          </div>

          <div className="lg:col-span-4 flex flex-col items-end gap-6 h-full justify-end">
             <p className="text-sm text-ink-secondary text-right max-w-[280px] leading-relaxed italic">
               "Architectural integrity begins with private documentation. Manage your streams below."
             </p>
          </div>
        </section>

        {/* Spatial Perspective Switch */}
        <nav className="mb-20">
           <div className="flex flex-wrap gap-x-12 gap-y-6 border-b border-grid pb-2 overflow-x-auto premium-scroll">
              {(['owned', 'invited', 'history'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className="relative group pb-4 transition-all cursor-pointer"
                >
                  <span className={`text-xs font-bold uppercase tracking-[0.3em] transition-colors ${
                    activeTab === tab ? 'text-ink-primary' : 'text-ink-tertiary hover:text-ink-secondary'
                  }`}>
                    {tab === 'owned' ? 'Owned Workspaces' : tab === 'invited' ? 'Guest Streams' : 'All Registry'}
                  </span>
                  {activeTab === tab && (
                    <motion.div 
                      layoutId="nav_underline"
                      className="absolute bottom-0 left-0 w-full h-1 bg-ink-primary"
                    />
                  )}
                  {/* Decorative Index */}
                  <span className="absolute -top-4 -right-2 text-[8px] font-bold text-ink-tertiary opacity-40">
                    {tab === 'owned' ? '01' : tab === 'invited' ? '02' : '03'}
                  </span>
                </button>
              ))}
           </div>
        </nav>

        {/* Grid Infrastructure */}
        <div className="min-h-[400px]">
           <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-t border-grid"
              >
                 {isLoading ? (
                   [...Array(3)].map((_, i) => (
                      <div key={i} className="h-[300px] border-r border-b border-grid animate-pulse p-8" />
                   ))
                 ) : boards.length === 0 ? (
                   <div className="col-span-full py-40 flex flex-col items-center justify-center text-center space-y-6 border-b border-grid">
                      <div className="w-16 h-16 rounded-full border border-grid flex items-center justify-center opacity-20">
                        <LayoutGrid className="w-6 h-6 text-ink-tertiary" />
                      </div>
                      <div className="space-y-2">
                        <p className="text-xl font-medium text-ink-secondary italic">
                          {activeTab === 'owned' ? "No claimed workspaces in this sector." : "Your guest registry is unoccupied."}
                        </p>
                        <p className="text-[10px] text-ink-tertiary uppercase tracking-widest">Awaiting spatial expansion</p>
                      </div>
                      <button 
                        onClick={() => router.push('/')}
                        className="group flex items-center gap-3 px-8 py-4 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:bg-ink-secondary transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Initiate New Registry
                      </button>
                   </div>
                 ) : (
                   boards.map((board, index) => (
                      <div key={board.id} className="border-r border-b border-grid">
                        <div className="relative group">
                           <DiscoveryCard 
                             {...board} 
                             index={index} 
                           />
                           {/* Dashboard Specific Overlays: Privacy Status */}
                           <div className="absolute top-4 right-4 pointer-events-none z-10">
                              <div className={`flex items-center gap-1.5 px-2 py-1 bg-white/80 backdrop-blur-sm border border-grid rounded-xs text-[8px] font-bold uppercase tracking-widest ${
                                board.isPublic ? 'text-ink-secondary' : 'text-ink-primary'
                              }`}>
                                 {board.isPublic ? (
                                   <Users className="w-2.5 h-2.5" />
                                 ) : (
                                   <Shield className="w-2.5 h-2.5" />
                                 )}
                                 {board.isPublic ? 'Public' : 'Private'}
                              </div>
                           </div>
                        </div>
                      </div>
                   ))
                 )}
              </motion.div>
           </AnimatePresence>
        </div>
      </main>

      {/* Aesthetic Footer Note */}
      <footer className="max-w-[1920px] mx-auto px-6 md:px-12 py-12 border-t border-grid flex items-center justify-between opacity-40">
         <span className="text-[10px] font-bold uppercase tracking-[0.5em]">Command Protocol — Auth Approved</span>
         <div className="flex gap-8 text-[10px] font-bold uppercase tracking-widest">
            <span>Spatial Sync: Active</span>
            <span>Unfiltered History Secured</span>
         </div>
      </footer>
    </div>
  );
}

