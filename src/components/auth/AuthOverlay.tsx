"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';

interface AuthOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register'; // Kept for API compatibility, but OTP unifies them
}

export function AuthOverlay({ isOpen, onClose, defaultMode }: AuthOverlayProps) {
  const { sendOtp, verifyOtp } = useAuth();
  
  const [step, setStep] = useState<'email' | 'otp' | 'migrate'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [anonymousBoards, setAnonymousBoards] = useState<any[]>([]);
  const [isExpired, setIsExpired] = useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && isOpen) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === 'true') {
        setIsExpired(true);
        setError("Your session has expired. Please sign in again.");
      }
    }
  }, [isOpen]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await sendOtp(email);
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await verifyOtp(email, code);
      if (res.has_conflict && res.anonymous_boards?.length > 0) {
        setAnonymousBoards(res.anonymous_boards || []);
        setStep('migrate');
        setIsSubmitting(false);
      } else {
        handleFinalize();
      }
    } catch (err: any) {
      setError(err.message || 'Invalid verification code');
      setIsSubmitting(false);
    }
  };

  const handleMigration = async (shouldMigrate: boolean) => {
    setIsSubmitting(true);
    setError(null);
    try {
      // Ensure tokens are in localStorage (they should be from verifyOtp)
      const accessToken = localStorage.getItem('access_token');
      if (!accessToken) {
        throw new Error("Authentication token missing. Please try signing in again.");
      }
      
      // User data is already in localStorage from verifyOtp success
      const userDataStr = localStorage.getItem('user_data');
      if (!userDataStr) throw new Error("Authentication failed");
      const userData = JSON.parse(userDataStr);
      
      if (shouldMigrate) {
        const { getGhostID } = await import('@/utils/ghostStorage');
        const sourceGhostId = await getGhostID();
        if (sourceGhostId) {
          await api.migrateGhostData(sourceGhostId);
        }
      }
      
      // Finalize Identity Switch
      const { saveGhostID } = await import('@/utils/ghostStorage');
      await saveGhostID(userData.ghost_id);
      
      handleFinalize();
      // Reload to apply new data context. 
      // If user clicked 'Not Now' (!shouldMigrate), redirect to home to avoid confusing state.
      // If they migrated, just reload current page.
      if (!shouldMigrate) {
        window.location.href = '/';
      } else {
        window.location.reload();
      }
      
    } catch (err: any) {
      setError(err.message || 'Action failed');
      setIsSubmitting(false);
    }
  };

  const handleFinalize = () => {
    onClose();
    setTimeout(() => {
      setStep('email');
      setEmail('');
      setCode('');
      setIsSubmitting(false);
    }, 500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-canvas/60 backdrop-blur-xl"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md bg-white shadow-tactile border border-ink-primary/5 rounded-sm overflow-hidden"
          >
            <div className="p-8">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-ink-primary tracking-tight uppercase">
                    {isExpired ? 'Session Expired' : (step === 'email' ? 'Welcome' : step === 'otp' ? 'Check your inbox' : 'Merge Data')}
                  </h2>
                  <p className="text-sm text-ink-tertiary mt-1">
                    {isExpired 
                      ? 'Please sign in to keep managing your workspaces'
                      : (step === 'email' 
                        ? 'Sign in or create an account with your email' 
                        : step === 'otp'
                        ? `We sent a code to ${email}`
                        : 'Move local boards to your account')}
                  </p>
                </div>
                <button 
                  onClick={onClose}
                  className="p-2 hover:bg-ink-primary/5 rounded-full transition-colors text-ink-tertiary hover:text-ink-primary cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {step === 'email' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-ink-tertiary px-1">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-tertiary" />
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-ink-primary/5 border-none h-12 pl-10 pr-4 text-sm text-ink-primary focus:ring-1 focus:ring-ink-primary/20 transition-all rounded-sm placeholder:text-ink-tertiary/50"
                        autoFocus
                      />
                    </div>
                  </div>

                  {error && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-500 bg-red-50 p-3 rounded-sm border border-red-100"
                    >
                      {error}
                    </motion.p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || !email}
                    className="w-full h-12 bg-ink-primary text-white text-xs font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:bg-ink-secondary active:scale-[0.98] disabled:opacity-50 transition-all rounded-sm mt-6 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white animate-spin rounded-full" />
                    ) : (
                      <>
                        Continue
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              ) : step === 'otp' ? (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-ink-tertiary px-1">Verification Code</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-tertiary" />
                      <input
                        required
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full bg-ink-primary/5 border-none h-12 pl-10 pr-4 text-sm text-ink-primary focus:ring-1 focus:ring-ink-primary/20 transition-all rounded-sm placeholder:text-ink-tertiary/50 tracking-widest font-mono"
                        autoFocus
                      />
                    </div>
                  </div>

                  {error && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-500 bg-red-50 p-3 rounded-sm border border-red-100"
                    >
                      {error}
                    </motion.p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || code.length < 6}
                    className="w-full h-12 bg-ink-primary text-white text-xs font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:bg-ink-secondary active:scale-[0.98] disabled:opacity-50 transition-all rounded-sm mt-6 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white animate-spin rounded-full" />
                    ) : (
                      <>
                        Verify & Sign In
                        <CheckCircle2 className="w-4 h-4" />
                      </>
                    )}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setStep('email')}
                    className="w-full text-center text-xs text-ink-tertiary hover:text-ink-primary mt-4 cursor-pointer"
                  >
                    Use a different email
                  </button>
                </form>
              ) : (
                <div className="space-y-6">
                   <p className="text-sm text-ink-secondary leading-relaxed">
                     You have <strong>{anonymousBoards.length} board{anonymousBoards.length !== 1 ? 's' : ''}</strong> on this device. Would you like to move them to your account?
                   </p>
                   
                   {anonymousBoards.length > 0 && (
                     <div className="max-h-40 overflow-y-auto space-y-2 p-3 bg-ink-primary/5 rounded-sm border border-ink-primary/10">
                       {anonymousBoards.map((board: any) => (
                         <div key={board.id} className="flex items-center gap-2 text-xs">
                           <div className="w-2 h-2 bg-ink-primary rounded-full" />
                           <span className="font-medium text-ink-primary">{board.title || 'Untitled Board'}</span>
                         </div>
                       ))}
                     </div>
                   )}
                   
                   <div className="grid grid-cols-2 gap-3">
                     <button
                       onClick={() => handleMigration(true)}
                       disabled={isSubmitting}
                       className="h-12 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-ink-secondary transition-all disabled:opacity-50 cursor-pointer"
                     >
                       {isSubmitting ? 'Merging...' : 'Move to Account'}
                     </button>
                     <button
                       onClick={() => handleMigration(false)}
                       disabled={isSubmitting}
                       className="h-12 border border-ink-primary text-ink-primary text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-ink-primary/5 transition-all disabled:opacity-50 cursor-pointer"
                     >
                       {isSubmitting ? 'Processing...' : 'Not Now'}
                     </button>
                   </div>
                   <p className="text-[10px] text-ink-tertiary text-center">
                     * Data remains anonymous and can be claimed later via Admin Link.
                   </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
