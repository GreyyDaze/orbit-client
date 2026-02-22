"use client";

import { motion } from "framer-motion";
import { Check, Orbit, Loader2, Star, Zap, Infinity as InfinityIcon, ShieldCheck, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import Link from "next/link";
import { useGhostProfile } from "@/hooks/useGhostProfile";
import { useAuth } from "@/providers/AuthProvider";
import { AuthOverlay } from "@/components/auth/AuthOverlay";

export default function PricingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile, isLoading: isProfileLoading } = useGhostProfile();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const handleUpgrade = async () => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }

    try {
      setIsRedirecting(true);
      const data = await api.createCheckoutSession();
      if (data && data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error("Failed to create checkout session:", err);
      setIsRedirecting(false);
    }
  };

  const tiers = [
    {
      name: "Ghost",
      price: "$0",
      description: "For ephemeral collaboration and quick feedback.",
      features: [
        "2 Active Boards",
        "30 Days of Persistence",
        "Real-time Spatial Sync",
        "Anonymous Identity",
        "Public Discovery Gallery"
      ],
      cta: "Current Tier",
      active: !profile?.is_pro && !isProfileLoading,
      highlight: false
    },
    {
      name: "Orbit Pro",
      price: "$29",
      period: "One-time",
      description: "For teams that need a permanent digital war-room.",
      features: [
        "Unlimited Boards",
        "Lifetime Data Persistence",
        "Priority Spatial Math Thread",
        "Custom Branding (Coming Soon)",
        "Advanced Analytics (Coming Soon)",
        "Pro Badge on Discovery"
      ],
      cta: profile?.is_pro ? "Already Pro" : "Upgrade to Pro",
      active: profile?.is_pro,
      highlight: true
    }
  ];

  return (
    <main className="min-h-screen bg-canvas bg-grid-dots selection:bg-ink-primary selection:text-white pb-32">
      {/* Header */}
      <header className="fixed top-0 left-0 w-full h-16 border-b-[0.5px] border-ink-primary/5 bg-canvas/80 backdrop-blur-md z-40 flex items-center justify-between px-6 md:px-12">
        <Link href="/" className="flex items-center gap-2 cursor-pointer">
          <Orbit className="w-5 h-5 text-ink-primary" />
          <span className="text-sm font-bold uppercase tracking-[0.2em] text-ink-primary">Orbit</span>
        </Link>
      </header>

      <div className="pt-32 px-6 max-w-7xl mx-auto">
        <div className="text-center space-y-4 mb-20">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ink-primary/5 border border-ink-primary/10 text-[10px] font-bold uppercase tracking-widest text-ink-tertiary"
          >
            <Star className="w-3 h-3 fill-ink-tertiary" />
            Pricing Protocol
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-medium tracking-tight text-ink-primary"
          >
            Own Your <span className="italic font-serif">Space.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-2xl mx-auto text-lg text-ink-secondary"
          >
            Choose the tier that matches your team's velocity. Free for ghosts, permanent for pros.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {tiers.map((tier, idx) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + idx * 0.1 }}
              className={`relative flex flex-col p-10 border rounded-sm transition-all shadow-tactile ${
                tier.highlight 
                  ? "bg-ink-primary text-white border-ink-primary scale-105 z-10" 
                  : "bg-white text-ink-primary border-ink-primary/5 hover:border-ink-primary/20"
              }`}
            >
              {tier.highlight && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-ink-secondary text-[10px] font-bold uppercase tracking-widest text-white rounded-full flex items-center gap-2">
                  <Zap className="w-3 h-3 fill-white" />
                  Most Powerful
                </div>
              )}

              <div className="mb-8">
                <h3 className={`text-sm font-bold uppercase tracking-[0.3em] mb-4 ${tier.highlight ? "opacity-70" : "text-ink-tertiary"}`}>
                  {tier.name}
                </h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-medium tracking-tighter">{tier.price}</span>
                  {tier.period && (
                    <span className={`text-sm font-medium ${tier.highlight ? "opacity-60" : "text-ink-tertiary"}`}>
                      / {tier.period}
                    </span>
                  )}
                </div>
                <p className={`mt-4 text-sm leading-relaxed ${tier.highlight ? "opacity-80" : "text-ink-secondary"}`}>
                  {tier.description}
                </p>
              </div>

              <div className="space-y-4 mb-10 flex-grow">
                {tier.features.map((feature) => (
                  <div key={feature} className="flex items-start gap-3">
                    <Check className={`w-4 h-4 mt-0.5 shrink-0 ${tier.highlight ? "text-white" : "text-ink-tertiary"}`} />
                    <span className={`text-sm font-medium ${tier.highlight ? "opacity-90" : "text-ink-primary"}`}>
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              <button
                onClick={tier.highlight ? handleUpgrade : undefined}
                disabled={tier.active || isRedirecting || (tier.highlight && profile?.is_pro)}
                className={`w-full h-14 rounded-sm flex items-center justify-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] transition-all cursor-pointer ${
                  tier.highlight
                    ? "bg-white text-ink-primary hover:bg-stone-100 disabled:opacity-50"
                    : "bg-ink-primary/5 text-ink-primary border border-ink-primary/10 disabled:opacity-30 disabled:cursor-default"
                }`}
              >
                {isRedirecting && tier.highlight ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  tier.cta
                )}
              </button>
            </motion.div>
          ))}
        </div>

        {/* FAQ/Policy Section */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-32 max-w-3xl mx-auto space-y-12"
        >
          <div className="flex items-center gap-4 text-ink-tertiary">
            <div className="h-px flex-grow bg-ink-primary/5" />
            <ShieldCheck className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-[0.3em]">Integrity Protocol</span>
            <div className="h-px flex-grow bg-ink-primary/5" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-4">
            <div className="space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-ink-primary flex items-center gap-2">
                <Clock className="w-3 h-3" />
                30-Day Limit
              </h4>
              <p className="text-xs text-ink-secondary leading-relaxed italic">
                Free Ghost accounts are ephemeral. At day 30, your boards are soft-deleted. At day 37, they are purged. Upgrade to PRO to freeze time for your data.
              </p>
            </div>
            <div className="space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-ink-primary flex items-center gap-2">
                <InfinityIcon className="w-3 h-3" />
                Board Limits
              </h4>
              <p className="text-xs text-ink-secondary leading-relaxed italic">
                Ghosts can only maintain 2 active boards. PRO members can orchestrate an unlimited number of workspaces across the galaxy.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <AuthOverlay 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        defaultMode="register"
      />
    </main>
  );
}
