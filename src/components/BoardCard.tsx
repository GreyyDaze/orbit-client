'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface BoardCardProps {
  id: string;
  title: string;
  noteCount: number;
  totalUpvotes: number;
  createdAt: string;
  index: number;
}

export default function BoardCard({
  id,
  title,
  noteCount,
  totalUpvotes,
  createdAt,
  index,
}: BoardCardProps) {
  const router = useRouter();
  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      onClick={() => router.push(`/board/${id}`)}
      className="group relative bg-canvas border border-grid rounded-4xl p-6 
                 cursor-pointer transition-tactile hover:shadow-floating
                 hover:border-ink-tertiary overflow-hidden"
    >
      {/* Subtle gradient on hover */}
      <div className="absolute inset-0 bg-linear-to-br from-transparent to-grid/50 
                      opacity-0 group-hover:opacity-100 transition-tactile" />

      {/* Content */}
      <div className="relative space-y-4">
        {/* Title */}
        <h3 className="text-lg font-semibold text-ink-primary line-clamp-2 
                       group-hover:text-ink-secondary transition-tactile">
          {title}
        </h3>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-ink-secondary">
          <div className="flex items-center gap-1.5">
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
                d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
              />
            </svg>
            <span>{noteCount} {noteCount === 1 ? 'note' : 'notes'}</span>
          </div>

          <div className="flex items-center gap-1.5">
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
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
            <span>{totalUpvotes || 0} {totalUpvotes === 1 ? 'upvote' : 'upvotes'}</span>
          </div>
        </div>

        {/* Date */}
        <div className="flex items-center gap-1.5 text-xs text-ink-tertiary">
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span>{formattedDate}</span>
        </div>
      </div>

      {/* Hover indicator */}
      <motion.div
        className="absolute bottom-0 left-0 right-0 h-0.5 bg-ink-primary"
        initial={{ scaleX: 0 }}
        whileHover={{ scaleX: 1 }}
        transition={{ duration: 0.3 }}
      />
    </motion.article>
  );
}
