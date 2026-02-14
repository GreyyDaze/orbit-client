'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Mail, LogOut, Loader2, Check } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  const { user, logout, updateProfile } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Sync state if user opens modal and expects fresh data
  const handleOpen = () => {
    if (user) setUsername(user.username);
  };

  const handleSave = async () => {
    if (!user || user.username === username) return;
    
    setIsSaving(true);
    try {
      await updateProfile(username);
      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 2000);
    } catch (e) {
      console.error(e);
      // Ideally show toast error
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    onClose();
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
            className="fixed inset-0 z-60 bg-black/40 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="fixed inset-0 z-61 flex items-center justify-center p-4 pointer-events-none"
          >
            <div 
              className="bg-white dark:bg-stone-900 w-full max-w-md rounded-xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 dark:border-stone-800">
                <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                  Account Settings
                </h2>
                <button 
                  onClick={onClose}
                  className="p-2 -mr-2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6">
                
                {/* Email (Read Only) */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Email Address
                  </label>
                  <div className="flex items-center gap-3 px-3 py-2.5 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-md text-stone-600 dark:text-stone-400">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm font-medium">{user?.email}</span>
                  </div>
                </div>

                {/* Username (Editable) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Display Name
                    </label>
                    {isSuccess && (
                      <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                        <Check className="w-3 h-3" /> Saved
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-md text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-white transition-all"
                        placeholder="Enter your name"
                      />
                    </div>
                    <button
                      onClick={handleSave}
                      disabled={isSaving || username === user?.username}
                      className="px-4 py-2 bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-sm font-bold rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-400">
                    This is how your identity will appear across all boards.
                  </p>
                </div>

              </div>

              {/* Footer (Logout) */}
              <div className="px-6 py-4 bg-stone-50 dark:bg-stone-950 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center">
                 <p className="text-xs text-stone-400">
                   Session active
                 </p>
                 <button
                   onClick={handleLogout}
                   className="flex items-center gap-2 px-3 py-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md text-sm font-medium transition-colors cursor-pointer"
                 >
                   <LogOut className="w-4 h-4" />
                   Sign out
                 </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
