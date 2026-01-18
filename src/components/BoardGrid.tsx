'use client';

import { motion } from 'framer-motion';
import BoardCard from './BoardCard';

interface Board {
  id: string;
  title: string;
  noteCount: number;
  totalUpvotes: number;
  createdAt: string;
}

interface BoardGridProps {
  boards: Board[];
  isLoading?: boolean;
  emptyMessage?: string;
}

export default function BoardGrid({
  boards,
  isLoading = false,
  emptyMessage = 'No boards found',
}: BoardGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="bg-canvas border border-grid rounded-sm p-6 animate-pulse"
          >
            <div className="space-y-4">
              <div className="h-6 bg-grid rounded w-3/4" />
              <div className="flex gap-4">
                <div className="h-4 bg-grid rounded w-20" />
                <div className="h-4 bg-grid rounded w-20" />
              </div>
              <div className="h-3 bg-grid rounded w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (boards.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-20 text-center"
      >
        <svg
          className="w-16 h-16 text-ink-tertiary mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p className="text-lg font-medium text-ink-secondary">{emptyMessage}</p>
        <p className="text-sm text-ink-tertiary mt-2">
          Create your first board to get started
        </p>
      </motion.div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {boards.map((board, index) => (
        <BoardCard key={board.id} {...board} index={index} />
      ))}
    </div>
  );
}
