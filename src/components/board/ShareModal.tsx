"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, Globe, Lock, Shield, Share2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  board: any;
  onUpdate: (data: any) => void;
  isOwner: boolean;
}

export function ShareModal({ isOpen, onClose, board, onUpdate, isOwner }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [adminTokenCopied, setAdminTokenCopied] = useState(false);

  if (!board) return null;

  const boardUrl = typeof window !== 'undefined' ? `${window.location.origin}/board/${board.id}` : '';
  const adminUrl = typeof window !== 'undefined' ? `${window.location.origin}/board/${board.id}?admin=${board.secret_admin_token}` : '';

  const copyToClipboard = (text: string, setter: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  const togglePrivacy = () => {
    if (!isOwner) return;
    onUpdate({ is_public: !board.is_public });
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
            className="relative w-full max-w-lg bg-white shadow-tactile border border-ink-primary/5 rounded-sm overflow-hidden"
          >
            <div className="p-8">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-ink-primary tracking-tight uppercase">Share Workspace</h2>
                  <p className="text-sm text-ink-tertiary mt-1">Control who can see and edit this board.</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-ink-primary/5 rounded-full transition-colors text-ink-tertiary cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-8">
                {/* Privacy Toggle */}
                <div className="space-y-4 p-6 bg-ink-primary/5 border border-ink-primary/5 rounded-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {board.is_public ? (
                        <Globe className="w-5 h-5 text-ink-primary" />
                      ) : (
                        <Lock className="w-5 h-5 text-ink-tertiary" />
                      )}
                      <div>
                        <p className="text-sm font-bold text-ink-primary uppercase tracking-wider">
                          {board.is_public ? 'Public Board' : 'Private Board'}
                        </p>
                        <p className="text-[10px] text-ink-tertiary">
                          {board.is_public 
                            ? 'Anyone with the link can view.' 
                            : 'Only you can view and edit.'}
                        </p>
                      </div>
                    </div>
                    {isOwner && (
                      <button 
                        onClick={togglePrivacy}
                        className={`h-8 px-4 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-all cursor-pointer ${
                          board.is_public 
                          ? 'bg-ink-primary text-white hover:bg-ink-secondary' 
                          : 'bg-white text-ink-primary border border-ink-primary/10 hover:bg-ink-primary/5'
                        }`}
                      >
                        {board.is_public ? 'Go Private' : 'Go Public'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Share Link */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-ink-tertiary px-1">Share Link</label>
                  <div className="relative flex gap-2">
                    <input
                      readOnly
                      value={boardUrl}
                      className="flex-1 bg-ink-primary/5 border-none h-12 px-4 text-sm text-ink-primary rounded-sm"
                    />
                    <button 
                      onClick={() => {
                        copyToClipboard(boardUrl, setCopied);
                        toast.success('Link copied to clipboard');
                      }}
                      className="h-12 px-6 bg-ink-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-sm flex items-center gap-2 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Master Link (Admin Recovery) */}
                {!board.owner && isOwner && (
                  <div className="space-y-3 pt-4 border-t border-ink-primary/5">
                    <div className="flex items-center gap-2 text-clay">
                      <Shield className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Master Recovery Link</span>
                    </div>
                    <p className="text-xs text-ink-tertiary leading-relaxed">
                      You are an anonymous creator. Save this link to regain admin access if you clear your cache or switch devices. 
                      <span className="font-bold text-ink-primary"> Do not share this link with others.</span>
                    </p>
                    <div className="relative flex gap-2 overflow-hidden">
                      <input
                        readOnly
                        type="password"
                        value={adminUrl}
                        className="flex-1 bg-clay/5 border border-clay/10 h-12 px-4 text-[10px] text-clay font-mono rounded-sm"
                      />
                      <button 
                        onClick={() => {
                          copyToClipboard(adminUrl, setAdminTokenCopied);
                          toast.success('Master Key copied to clipboard');
                        }}
                        className="h-12 px-6 border border-clay/20 text-clay text-[10px] font-bold uppercase tracking-widest rounded-sm flex items-center gap-2 hover:bg-clay/5 cursor-pointer"
                      >
                        {adminTokenCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        Copy Master
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-ink-primary/5 p-6 border-t border-ink-primary/5">
               <div className="flex gap-3 items-start">
                 <AlertCircle className="w-4 h-4 text-ink-tertiary shrink-0 mt-0.5" />
                 <p className="text-[10px] text-ink-tertiary leading-relaxed uppercase tracking-wider">
                   Private boards are only accessible to the owner. Public boards can be indexed by the search engine and viewed by anyone.
                 </p>
               </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
