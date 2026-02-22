"use client";

import { motion } from "framer-motion";
import { Check, Orbit, ArrowRight, Sparkles, LayoutGrid } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";

export default function PaymentSuccessPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Invalidate the profile query to show the new PRO status
    queryClient.invalidateQueries({ queryKey: ['ghost-profile'] });
  }, [queryClient]);

  return (
    <main className="min-h-screen bg-canvas bg-grid-dots flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white border border-ink-primary/5 shadow-tactile p-12 rounded-sm text-center relative overflow-hidden">
        {/* Success Sparks */}
        <div className="absolute top-0 inset-x-0 h-1 bg-ink-primary" />
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 12, stiffness: 200 }}
          className="w-20 h-20 bg-ink-primary rounded-full flex items-center justify-center mx-auto mb-8 shadow-floating"
        >
          <Check className="w-10 h-10 text-white" strokeWidth={3} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ink-primary/5 border border-ink-primary/10 text-[10px] font-bold uppercase tracking-widest text-ink-tertiary mb-2">
            <Sparkles className="w-3 h-3 fill-ink-tertiary" />
            Upgrade Synchronized
          </div>
          <h1 className="text-3xl font-medium tracking-tight text-ink-primary">
            Welcome to <span className="italic font-serif">Orbit Pro.</span>
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed italic">
            Your identity has been elevated. All board limits have been removed and your data is now permanent in the galaxy.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-12 space-y-4"
        >
          <Link href="/dashboard">
            <button className="w-full h-14 bg-ink-primary text-white flex items-center justify-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] rounded-sm hover:bg-ink-secondary transition-all cursor-pointer group shadow-tactile">
              <LayoutGrid className="w-4 h-4" />
              Enter Dashboard
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
          
          <Link href="/">
            <button className="w-full h-14 bg-white text-ink-tertiary flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:text-ink-primary transition-all">
              <Orbit className="w-3 h-3" />
              Return Home
            </button>
          </Link>
        </motion.div>

        {/* Decorative elements */}
        <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-ink-primary/5 rounded-full blur-3xl" />
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-ink-primary/5 rounded-full blur-3xl" />
      </div>
    </main>
  );
}
