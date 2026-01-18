'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface BoardClaimButtonProps {
  boardId: string;
  isAuthenticated: boolean;
  isClaimed: boolean;
  isAdmin: boolean;
  onClaim: () => Promise<void>;
}

export default function BoardClaimButton({
  boardId,
  isAuthenticated,
  isClaimed,
  isAdmin,
  onClaim,
}: BoardClaimButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Case 1: Board unclaimed + I am the Creator (Admin). Show Claim button.
  if (!isClaimed && isAdmin) {
    const handleClaim = async () => {
      setIsLoading(true);
      try {
        await onClaim();
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } catch (error) {
        console.error('Failed to claim board:', error);
      } finally {
        setIsLoading(false);
      }
    };

    return (
      <AnimatePresence mode="wait">
        {showSuccess ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex items-center gap-2 px-4 py-2 bg-note-sage rounded-sm"
          >
            <svg className="w-4 h-4 text-green-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm font-medium text-green-900">Board claimed successfully</span>
          </motion.div>
        ) : (
          <motion.button
            key="button"
            onClick={handleClaim}
            disabled={isLoading}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="group relative px-4 py-2 bg-ink-primary text-canvas rounded-sm transition-tactile hover:shadow-floating disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden cursor-pointer"
          >
            <motion.div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent" initial={{ x: '-100%' }} whileHover={{ x: '100%' }} transition={{ duration: 0.6, ease: 'easeInOut' }} />
            <span className="relative flex items-center gap-2 text-sm font-medium">
              {isLoading ? 'Claiming...' : 'Claim This Board'}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    );
  }

  // Case 2: Board is claimed (by me or anyone). Hide button as status is shown in badge/header. 
  return null;

  const handleClaim = async () => {
    setIsLoading(true);
    try {
      await onClaim();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to claim board:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {showSuccess ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="flex items-center gap-2 px-4 py-2 bg-note-sage rounded-sm"
        >
          <svg
            className="w-4 h-4 text-green-700"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span className="text-sm font-medium text-green-900">
            Board claimed successfully
          </span>
        </motion.div>
      ) : (
        <motion.button
          key="button"
          onClick={handleClaim}
          disabled={isLoading}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="group relative px-4 py-2 bg-ink-primary text-canvas rounded-sm 
                     transition-tactile hover:shadow-floating disabled:opacity-50
                     disabled:cursor-not-allowed overflow-hidden"
        >
          {/* Shimmer effect on hover */}
          <motion.div
            className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent"
            initial={{ x: '-100%' }}
            whileHover={{ x: '100%' }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
          />
          
          <span className="relative flex items-center gap-2 text-sm font-medium">
            {isLoading ? (
              <>
                <motion.svg
                  className="w-4 h-4"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </motion.svg>
                Claiming...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Claim This Board
              </>
            )}
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
