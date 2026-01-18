'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Share2, MessageSquare, Heart, ArrowUpRight } from 'lucide-react';

interface PremiumBoardCardProps {
  id: string;
  title: string;
  noteCount: number;
  totalUpvotes: number;
  createdAt: string;
  index: number;
}

export default function DiscoveryCard({
  id,
  title,
  noteCount,
  totalUpvotes,
  createdAt,
  index,
}: PremiumBoardCardProps) {
  const router = useRouter();
  
  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ 
        duration: 0.8, 
        delay: (index % 3) * 0.1, 
        ease: [0.23, 1, 0.32, 1] 
      }}
      onClick={() => router.push(`/board/${id}`)}
      className="group relative flex flex-col bg-canvas border-l border-ink-primary/10 hover:border-ink-primary p-0 cursor-pointer overflow-hidden transition-all duration-700"
    >
      {/* Top Banner: Stats */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-grid opacity-60 group-hover:opacity-100 transition-opacity">
         <span className="text-[9px] font-bold uppercase tracking-[0.4em] text-ink-tertiary">
           Entry 0{index + 1}
         </span>
         <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
               <MessageSquare className="w-3 h-3 text-ink-tertiary" />
               <span className="text-[10px] font-bold text-ink-secondary">{noteCount}</span>
            </div>
            <div className="flex items-center gap-1">
               <Heart className="w-3 h-3 text-ink-tertiary" />
               <span className="text-[10px] font-bold text-ink-secondary">{totalUpvotes}</span>
            </div>
         </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-8 space-y-6 relative">
         {/* Spatial Preview (Abstract dots) */}
         <div className="absolute top-8 right-8 w-16 h-16 grid grid-cols-4 gap-1 opacity-10 group-hover:opacity-30 group-hover:rotate-12 transition-all duration-1000">
            {[...Array(12)].map((_, i) => (
               <div key={i} className={`w-full h-full rounded-full ${i % 3 === 0 ? 'bg-ink-primary' : 'bg-ink-tertiary'}`} />
            ))}
         </div>

         <div className="space-y-2 max-w-[80%]">
            <h3 className="text-3xl font-medium tracking-tight text-ink-primary leading-tight group-hover:text-ink-secondary transition-colors">
               {title}
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-tertiary">
               Captured {formattedDate}
            </p>
         </div>
      </div>

      {/* Action Line */}
      <div className="px-8 py-6 flex items-center justify-between group-hover:bg-ink-primary/5 transition-colors">
         <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-ink-primary rounded-full group-hover:scale-150 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-ink-secondary">Enter Workspace</span>
         </div>
         <ArrowUpRight className="w-5 h-5 text-ink-tertiary group-hover:text-ink-primary group-hover:translate-x-1 group-hover:-translate-y-1 transition-all" />
      </div>

      {/* Kinetic Border Reveal */}
      <motion.div 
        className="absolute bottom-0 left-0 h-1 bg-ink-primary w-full origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-700 ease-out"
      />
    </motion.div>
  );
}
