'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Lock, Globe, RefreshCw, Trash2, 
  Copy, Check, Wind, LayoutGrid, Focus, 
  ShieldAlert, Settings, Key, UserPlus, Mail, Trash, AlertTriangle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface BoardSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  boardId: string;
  isPublic: boolean;
  onTogglePrivacy: (isPublic: boolean) => Promise<void>;
  onRevokeLink: () => Promise<{ newAdminToken: string }>;
  
  // Canvas Controls
  onEntropy?: () => void;
  onReorganize?: () => void;
  onResetView?: () => void;
  onDelete?: () => Promise<void>;
  
  // Auth enforcement
  isAuthenticated?: boolean;
  onLoginRequired?: () => void;
  initialToken?: string;
  invites?: Array<{ email: string; invited_at: string }>;
  onRefreshInvites?: () => void;
}

export default function BoardSettingsModal({
  isOpen,
  onClose,
  boardId,
  isPublic,
  onTogglePrivacy,
  onRevokeLink,
  onEntropy,
  onReorganize,
  onResetView,
  onDelete,
  isAuthenticated,
  onLoginRequired,
  initialToken,
  invites = [],
  onRefreshInvites
}: BoardSettingsModalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'general' | 'invites' | 'requests' | 'canvas' | 'danger'>('general');
  const [isLoading, setIsLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Confirmation States
  const [confirmRevokeEmail, setConfirmRevokeEmail] = useState<string | null>(null);
  const [confirmRegenKey, setConfirmRegenKey] = useState(false);
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false);
  const [accessRequests, setAccessRequests] = useState<any[]>([]);
  const [isRequestsLoading, setIsRequestsLoading] = useState(false);

  // Initialize or reset token when modal state changes
  useEffect(() => {
    if (isOpen) {
      if (initialToken) setAdminToken(initialToken);
      fetchRequests();
    } else {
      setAdminToken(null);
      setConfirmRevokeEmail(null);
      setConfirmRegenKey(false);
      setConfirmDeleteBoard(false);
    }
  }, [isOpen, initialToken]);

  const fetchRequests = async () => {
    if (!isOpen) return;
    setIsRequestsLoading(true);
    try {
      const data = await api.getAccessRequests(boardId, adminToken || undefined);
      setAccessRequests(data || []);
    } catch (err) {
      console.error("Failed to fetch requests:", err);
    } finally {
      setIsRequestsLoading(false);
    }
  };

  const handleRequestAction = async (requestId: number, status: 'APPROVED' | 'REJECTED') => {
    setIsLoading(true);
    try {
      await api.handleAccessRequest(boardId, requestId, status, adminToken || undefined);
      toast.success(`Request ${status.toLowerCase()}`);
      fetchRequests();
      onRefreshInvites?.();
    } catch (err: any) {
      toast.error(err.message || "Action failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Reset to 'general' if the current tab becomes hidden (e.g. invites on public board)
  useEffect(() => {
    if (isPublic && activeTab === 'invites') {
      setActiveTab('general');
    }
  }, [isPublic, activeTab]);

  const handleCopy = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const baseUrl = typeof window !== 'undefined' ? `${window.location.origin}/board/${boardId}` : '';
  const adminUrl = adminToken ? `${baseUrl}?admin=${adminToken}` : '';

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsLoading(true);
    try {
      await api.inviteUser(boardId, inviteEmail.trim(), adminToken || undefined);
      setInviteEmail('');
      onRefreshInvites?.();
      toast.success(`Invitation sent to ${inviteEmail.trim()}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to invite user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveInvite = async (email: string) => {
    if (confirmRevokeEmail !== email) {
      setConfirmRevokeEmail(email);
      setTimeout(() => setConfirmRevokeEmail(null), 3000);
      return;
    }

    setIsLoading(true);
    try {
      await api.removeInvite(boardId, email, adminToken || undefined);
      onRefreshInvites?.();
      toast.success(`Access revoked for ${email}`);
      setConfirmRevokeEmail(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove invite');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenKey = async () => {
    if (!confirmRegenKey) {
      setConfirmRegenKey(true);
      setTimeout(() => setConfirmRegenKey(false), 3000);
      return;
    }

    setIsLoading(true);
    try {
      const response = await onRevokeLink();
      const newToken = (response as any).new_admin_token || (response as any).newAdminToken;
      if (newToken) {
        setAdminToken(newToken);
        localStorage.setItem(`admin_token_${boardId}`, newToken);
        toast.success('Master Key regenerated');
      }
      setConfirmRegenKey(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to regenerate key');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteBoard = async () => {
    if (!confirmDeleteBoard) {
      setConfirmDeleteBoard(true);
      setTimeout(() => setConfirmDeleteBoard(false), 4000);
      return;
    }

    setIsLoading(true);
    try {
      await onDelete?.();
      toast.success('Board deleted permanently');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete board');
    } finally {
      setIsLoading(false);
    }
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
            className="fixed inset-0 bg-ink-primary/20 backdrop-blur-sm z-50 transition-all cursor-zoom-out"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="fixed inset-0 m-auto w-full max-w-lg h-fit bg-canvas border border-grid shadow-floating rounded-md z-50 overflow-hidden pointer-events-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-grid bg-canvas/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-sm bg-grid flex items-center justify-center text-ink-primary">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink-primary">Board Settings</h2>
                  <p className="text-xs text-ink-secondary">Manage access and layout</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-ink-primary/5 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5 text-ink-tertiary" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex p-1 mx-6 mt-6 bg-grid rounded-sm gap-1 overflow-x-auto no-scrollbar">
              {(['general', 'invites', 'requests', 'canvas', 'danger'] as const)
                .filter(tab => (tab !== 'invites' && tab !== 'requests') || !isPublic)
                .map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 min-w-[70px] py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                      activeTab === tab 
                        ? 'bg-canvas shadow-sm text-ink-primary' 
                        : 'text-ink-tertiary hover:text-ink-secondary'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
            </div>

            {/* Content */}
            <div className="p-6 min-h-[300px]">
              <AnimatePresence mode="wait">
                {activeTab === 'general' && (
                  <motion.div
                    key="general"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-6"
                  >
                    {/* Privacy */}
                    <div className="space-y-3">
                      <label className="text-sm font-semibold text-ink-primary">Visibility</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => {
                            onTogglePrivacy(true);
                            toast.info('Board is now Public');
                          }}
                          className={`p-3 rounded-sm border cursor-pointer ${
                            isPublic 
                              ? 'border-ink-primary bg-ink-primary/5 shadow-inner' 
                              : 'border-grid hover:border-ink-tertiary'
                          } text-left transition-all`}
                        >
                          <Globe className="w-4 h-4 mb-2 opacity-80" />
                          <div className="text-sm font-medium">Public</div>
                          <div className="text-[10px] text-ink-secondary mt-1">Visible in gallery</div>
                        </button>
                        <button
                          onClick={() => {
                            if (!isAuthenticated && onLoginRequired) {
                              onLoginRequired();
                              return;
                            }
                            onTogglePrivacy(false);
                            toast.info('Board is now Private');
                          }}
                          className={`p-3 rounded-sm border cursor-pointer ${
                            !isPublic 
                              ? 'border-ink-primary bg-ink-primary/5 shadow-inner' 
                              : 'border-grid hover:border-ink-tertiary'
                          } text-left transition-all`}
                        >
                          <Lock className="w-4 h-4 mb-2 opacity-80" />
                          <div className="text-sm font-medium">Private</div>
                          <div className="text-[10px] text-ink-secondary mt-1">
                            {!isAuthenticated ? 'Sign in required' : 'Only you can access'}
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Admin Master Key Section */}
                    <div className="space-y-4 pt-6 border-t border-grid">
                      <div className="flex items-center gap-2 mb-1">
                        <Key className={`w-4 h-4 ${adminToken ? 'text-purple-600' : 'text-stone-400'}`} />
                        <h3 className="text-sm font-bold text-ink-primary">Admin Master Key</h3>
                      </div>

                      {adminToken ? (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="space-y-3"
                        >
                          <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                              <span className="text-[10px] font-bold text-ink-tertiary uppercase tracking-widest">Link</span>
                            </div>
                            <input
                              readOnly
                              value={adminUrl}
                              className="block w-full pl-12 pr-24 py-3 bg-purple-50/30 border border-purple-100 rounded-sm text-xs font-mono text-purple-900 focus:ring-1 focus:ring-purple-400 outline-none"
                            />
                            <button
                              onClick={() => handleCopy(adminUrl, setCopiedKey)}
                              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-white border border-purple-200 rounded-sm text-[10px] font-bold uppercase tracking-widest text-purple-700 shadow-sm hover:bg-purple-50 transition-all active:scale-95 cursor-pointer"
                            >
                              {copiedKey ? <Check className="w-3 h-3 mx-auto" /> : 'Copy Key'}
                            </button>
                          </div>
                          <div className="p-3 bg-blue-50/50 rounded-sm border border-blue-100 flex gap-3">
                            <ShieldAlert className="w-4 h-4 text-blue-600 shrink-0" />
                            <p className="text-[10px] text-blue-800 leading-relaxed">
                              <span className="font-bold uppercase tracking-tight">One-Time Visibility:</span> Save this now. This link will be hidden once you close this window to protect your board.
                            </p>
                          </div>
                        </motion.div>
                      ) : (
                        <div className="p-6 bg-stone-50/50 border border-dashed border-stone-200 rounded-sm text-center">
                          <div className="w-10 h-10 bg-white border border-stone-100 rounded-full flex items-center justify-center mx-auto mb-3 shadow-tactile">
                            <Lock className="w-4 h-4 text-stone-300" />
                          </div>
                          <p className="text-[10px] text-ink-tertiary font-medium uppercase tracking-widest mb-4">
                            Master Key is encrypted
                          </p>
                          <p className="text-[11px] text-ink-secondary leading-relaxed mb-6 max-w-[240px] mx-auto">
                            If you lost your admin link, you must regenerate it. This will invalidate all previous admin links.
                          </p>
                          <button 
                             onClick={handleRegenKey}
                             disabled={isLoading}
                             className={`inline-flex items-center gap-2 px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer ${
                               confirmRegenKey 
                               ? 'bg-orange-500 text-white animate-pulse' 
                               : 'bg-ink-primary text-white hover:bg-ink-secondary'
                             }`}
                          >
                            {isLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : confirmRegenKey ? <AlertTriangle className="w-3 h-3" /> : <RefreshCw className="w-3 h-3" />}
                            {confirmRegenKey ? 'Click to Confirm Regen' : 'Revoke & Regenerate'}
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'invites' && (
                  <motion.div
                    key="invites"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-6"
                  >
                    <div className="space-y-3">
                       <label className="text-sm font-semibold text-ink-primary">Invite Contributors</label>
                       <form onSubmit={handleInvite} className="flex gap-2">
                         <div className="relative flex-1">
                           <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-tertiary" />
                           <input
                             type="email"
                             value={inviteEmail}
                             onChange={(e) => setInviteEmail(e.target.value)}
                             placeholder="collaborator@example.com"
                             className="w-full pl-10 pr-4 py-2 bg-ink-primary/5 border border-grid rounded-sm text-sm focus:ring-1 focus:ring-ink-primary/20 outline-none"
                           />
                         </div>
                         <button 
                           type="submit"
                           disabled={isLoading || !inviteEmail}
                           className="px-4 py-2 bg-ink-primary text-white text-xs font-bold uppercase tracking-wider rounded-sm hover:shadow-floating transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                         >
                           {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                         </button>
                       </form>
                       <p className="text-[10px] text-ink-tertiary">
                         Invited users must sign in with their email to access private boards.
                       </p>
                    </div>

                    <div className="space-y-2">
                       <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-tertiary mb-3">Active Invitations</h4>
                       <div className="space-y-2 max-h-[160px] overflow-y-auto premium-scroll pr-2">
                         {invites.length > 0 ? invites.map((invite) => (
                           <div key={invite.email} className="flex items-center justify-between p-3 bg-grid/30 rounded-sm border border-grid/50 group">
                             <div className="flex flex-col">
                               <span className="text-sm font-medium text-ink-primary">{invite.email}</span>
                               <span className="text-[10px] text-ink-tertiary">Added {new Date(invite.invited_at).toLocaleDateString()}</span>
                             </div>
                             <button
                               onClick={() => handleRemoveInvite(invite.email)}
                               className={`p-2 transition-all cursor-pointer rounded-sm ${
                                 confirmRevokeEmail === invite.email 
                                 ? 'bg-red-500 text-white scale-110 shadow-lg' 
                                 : 'text-ink-tertiary hover:text-red-500 hover:bg-red-50'
                               }`}
                               title={confirmRevokeEmail === invite.email ? "Confirm Removal" : "Remove Invite"}
                             >
                               {confirmRevokeEmail === invite.email ? <Check className="w-4 h-4" /> : <Trash className="w-4 h-4" />}
                             </button>
                           </div>
                         )) : (
                           <div className="py-8 text-center border border-dashed border-grid rounded-sm">
                             <p className="text-xs text-ink-tertiary italic">No invitations yet.</p>
                           </div>
                         )}
                       </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'requests' && (
                  <motion.div
                    key="requests"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                       <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-tertiary">Access Requests</h4>
                       {isRequestsLoading && <RefreshCw className="w-3 h-3 animate-spin text-ink-tertiary" />}
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto premium-scroll pr-2">
                      {accessRequests.length > 0 ? accessRequests.map((req) => (
                        <div key={req.id} className="p-4 bg-white border border-grid rounded-sm flex flex-col gap-3 shadow-sm hover:shadow-tactile transition-all">
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-ink-primary/5 flex items-center justify-center text-ink-primary text-[10px] font-mono">
                                   {req.email?.charAt(0).toUpperCase() || '?'}
                                </div>
                                <div>
                                   <div className="text-sm font-medium text-ink-primary">{req.email}</div>
                                   <div className="text-[10px] text-ink-tertiary uppercase tracking-tighter italic">Requested {new Date(req.created_at).toLocaleDateString()}</div>
                                </div>
                              </div>
                           </div>
                           
                           {req.message && (
                             <div className="p-2.5 bg-canvas/50 border-l-2 border-ink-primary/10 text-[11px] text-ink-secondary italic font-serif leading-relaxed">
                               "{req.message}"
                             </div>
                           )}

                           <div className="flex gap-2 pt-1 border-t border-grid/50 mt-1">
                              <button
                                onClick={() => handleRequestAction(req.id, 'APPROVED')}
                                disabled={isLoading}
                                className="flex-1 py-2 bg-black text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:scale-[1.02] active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleRequestAction(req.id, 'REJECTED')}
                                disabled={isLoading}
                                className="flex-1 py-2 border border-grid text-ink-tertiary text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-all disabled:opacity-50 cursor-pointer"
                              >
                                Reject
                              </button>
                           </div>
                        </div>
                      )) : !isRequestsLoading ? (
                        <div className="py-12 text-center border border-dashed border-grid rounded-sm space-y-3">
                           <ShieldAlert className="w-8 h-8 text-stone-200 mx-auto" />
                           <p className="text-[11px] text-ink-tertiary italic max-w-[200px] mx-auto leading-relaxed">
                             "No spirits are currently knocking at the gate of this workspace."
                           </p>
                        </div>
                      ) : (
                        <div className="py-12 flex justify-center">
                           <RefreshCw className="w-6 h-6 animate-spin text-ink-tertiary/20" />
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'canvas' && (
                  <motion.div
                    key="canvas"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-4"
                  >
                    <button
                      onClick={() => {
                        onResetView?.();
                        toast.success('Camera centered');
                      }}
                      className="w-full flex items-center gap-3 p-4 rounded-sm border border-grid hover:border-ink-primary/30 hover:bg-grid/20 transition-all group text-left cursor-pointer"
                    >
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-sm group-hover:bg-blue-100 transition-colors">
                        <Focus className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-ink-primary">Reset Viewport</div>
                        <div className="text-xs text-ink-secondary">Center the camera on origin</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onReorganize?.();
                        toast.success('Workspace structured');
                      }}
                      className="w-full flex items-center gap-3 p-4 rounded-sm border border-grid hover:border-ink-primary/30 hover:bg-grid/20 transition-all group text-left cursor-pointer"
                    >
                      <div className="p-2 bg-purple-50 text-purple-600 rounded-sm group-hover:bg-purple-100 transition-colors">
                        <LayoutGrid className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-ink-primary">Reorganize Workspace</div>
                        <div className="text-xs text-ink-secondary">Snap all notes to a clean grid</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onEntropy?.();
                        toast.success('Entropy applied');
                      }}
                      className="w-full flex items-center gap-3 p-4 rounded-sm border border-grid hover:border-ink-primary/30 hover:bg-grid/20 transition-all group text-left cursor-pointer"
                    >
                      <div className="p-2 bg-orange-50 text-orange-600 rounded-sm group-hover:bg-orange-100 transition-colors">
                        <Wind className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-ink-primary">Add Entropy</div>
                        <div className="text-xs text-ink-secondary">Slightly scatter notes for a natural feel</div>
                      </div>
                    </button>
                  </motion.div>
                )}

                {activeTab === 'danger' && (
                  <motion.div
                    key="danger"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-4 pt-4"
                  >
                    <div className="p-4 border border-red-200 bg-red-50/50 rounded-sm space-y-4">
                      <div className="flex items-center gap-3 text-red-700">
                        <ShieldAlert className="w-5 h-5" />
                        <h3 className="text-sm font-bold">Danger Zone</h3>
                      </div>
                      <p className="text-xs text-red-600/80 leading-relaxed">
                        Deleting this board will permanently remove all associated notes.
                        This action cannot be undone.
                      </p>
                      <div className="flex flex-col gap-2">
                        <motion.button
                          layout
                          onClick={handleDeleteBoard}
                          disabled={isLoading}
                          className={`w-full py-3 text-white rounded-sm text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer ${
                            confirmDeleteBoard 
                            ? 'bg-red-700' 
                            : 'bg-red-600 hover:bg-red-700'
                          }`}
                        >
                          {isLoading ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : confirmDeleteBoard ? (
                            <div className="flex items-center gap-2 animate-pulse">
                              <AlertTriangle className="w-4 h-4" />
                              <span>CONFIRM PERMANENT DELETION</span>
                            </div>
                          ) : (
                            <>
                              <Trash2 className="w-4 h-4" />
                              <span>Delete Board Permanently</span>
                            </>
                          )}
                        </motion.button>
                        
                        {confirmDeleteBoard && !isLoading && (
                          <motion.button
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            onClick={() => setConfirmDeleteBoard(false)}
                            className="w-full py-2 text-ink-tertiary hover:text-ink-primary text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
                          >
                            Cancel
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
