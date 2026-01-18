'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, TrendingUp, Clock, Filter, Orbit, Sparkles, LayoutGrid } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import DiscoveryCard from '@/components/DiscoveryCard';
import Link from 'next/link';

interface Board {
  id: string;
  title: string;
  noteCount: number;
  totalUpvotes: number;
  createdAt: string;
}

export default function DiscoverPage() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');

  useEffect(() => {
    fetchBoards();
  }, [debouncedSearch, sortBy]);

  const fetchBoards = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append('search', debouncedSearch);
      params.append('sort', sortBy);
      
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/workspace/boards/discover/?${params}`
      );
      const data = await response.json();
      
      const results: Board[] = (data.results || []).map((b: any) => ({
        id: b.id,
        title: b.title,
        noteCount: b.note_count || 0,
        totalUpvotes: b.total_upvotes || 0,
        createdAt: b.created_at
      }));
      
      setBoards(results);
    } catch (error) {
      console.error('Failed to fetch boards:', error);
    } finally {
      setIsLoading(false);
    }
  };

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
            <Link href="/dashboard" className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-secondary hover:text-ink-primary transition-colors">
              Dashboard
            </Link>
            <div className="h-4 w-px bg-grid" />
            <Link href="/" className="px-4 py-2 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:bg-ink-secondary transition-all">
              Create Board
            </Link>
          </div>
        </div>
      </motion.header>

      <main className="relative pt-32 pb-40 px-6 md:px-12 max-w-[1920px] mx-auto">
        {/* Asymmetric Hero Section */}
        <section className="mb-32">
          <div className="max-w-4xl space-y-4">
             <motion.div
               initial={{ opacity: 0, x: -10 }}
               animate={{ opacity: 1, x: 0 }}
               transition={{ duration: 0.8 }}
               className="flex items-center gap-3 text-ink-tertiary"
             >
                <div className="w-8 h-px bg-ink-tertiary" />
                <span className="text-[10px] font-bold uppercase tracking-[0.4em]">Public Registry</span>
             </motion.div>
             
             <motion.h1 
               initial={{ opacity: 0, y: 30 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.8, delay: 0.1 }}
               className="text-7xl md:text-9xl font-medium tracking-tighter text-ink-primary leading-[0.85]"
             >
               Explore the <br />
               <span className="text-ink-tertiary font-serif italic">Shared</span> Horizon.
             </motion.h1>
          </div>
        </section>

        {/* Structural Search Line */}
        <section className="mb-20 space-y-12">
          <div className="relative group">
             <div className="flex items-center gap-6">
                <Search className="w-8 h-8 md:w-12 md:h-12 text-ink-tertiary group-focus-within:text-ink-primary transition-colors" />
                <input
                  type="text"
                  placeholder="Query Global Streams..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-4xl md:text-6xl font-medium tracking-tight text-ink-primary placeholder:text-ink-primary/5 focus:outline-none transition-all py-4"
                />
             </div>
             
             {/* The "Line" - Structural Anchor */}
             <div className="relative h-px w-full bg-grid overflow-hidden">
                <motion.div 
                   animate={{ 
                     x: searchQuery ? '0%' : '-100%',
                     opacity: searchQuery ? 1 : 0
                   }}
                   className="absolute inset-0 bg-ink-primary h-full w-full"
                />
             </div>

             {/* Metadata Overlay */}
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between mt-6 gap-6">
                <div className="flex items-center gap-8">
                   <div className="space-y-0.5">
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-primary flex items-center gap-2">
                        <div className="w-1 h-1 bg-ink-primary rounded-full" />
                        Index {boards.length.toString().padStart(2, '0')}
                      </div>
                      <p className="text-[9px] text-ink-tertiary uppercase tracking-widest pl-3">Active Results</p>
                   </div>
                   
                   {searchQuery && (
                      <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => setSearchQuery('')}
                        className="text-[10px] font-bold uppercase tracking-widest text-ink-tertiary hover:text-red-500 transition-colors"
                      >
                        [ Clear Query ]
                      </motion.button>
                   )}
                </div>

                <div className="flex items-center gap-1 bg-grid/10 p-0.5 border border-grid/50 rounded-xs">
                  <button
                    onClick={() => setSortBy('recent')}
                    className={`px-4 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] transition-all ${
                      sortBy === 'recent' 
                        ? 'bg-ink-primary text-white' 
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Recent
                  </button>
                  <button
                    onClick={() => setSortBy('popular')}
                    className={`px-4 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] transition-all ${
                      sortBy === 'popular' 
                        ? 'bg-ink-primary text-white' 
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Popular
                  </button>
                </div>
             </div>
          </div>
        </section>

        {/* Asymmetric Board Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-t border-grid">
           {isLoading ? (
             [...Array(6)].map((_, i) => (
                <div key={i} className="h-[300px] border-r border-b border-grid animate-pulse p-8" />
             ))
           ) : boards.length === 0 ? (
             <div className="col-span-full py-40 flex flex-col items-center justify-center text-center space-y-4">
                <LayoutGrid className="w-12 h-12 text-ink-tertiary opacity-10" />
                <p className="text-xl font-medium text-ink-secondary italic">
                  Search query yielding no results.
                </p>
                <button 
                  onClick={() => setSearchQuery('')}
                  className="text-[10px] font-bold uppercase tracking-widest text-ink-primary border-b border-ink-primary pb-1"
                >
                  Clear Spectrum
                </button>
             </div>
           ) : (
             boards.map((board, index) => (
                <div key={board.id} className="border-r border-b border-grid last:border-r-0">
                  <DiscoveryCard 
                    {...board} 
                    index={index} 
                  />
                </div>
             ))
           )}
        </div>
      </main>

      {/* Aesthetic Footer Note */}
      <footer className="max-w-[1920px] mx-auto px-6 md:px-12 py-12 border-t border-grid flex items-center justify-between opacity-40">
         <span className="text-[10px] font-bold uppercase tracking-[0.5em]">Orbit Protocol © 2026</span>
         <div className="flex gap-8 text-[10px] font-bold uppercase tracking-widest">
            <span>Spatial Integrity Checked</span>
            <span>Unfiltered Dialogue Guaranteed</span>
         </div>
      </footer>
    </div>
  );
}

