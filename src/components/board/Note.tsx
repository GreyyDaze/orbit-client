"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "framer-motion";
import { Trash2, X, Heart } from "lucide-react";
import { NOTE_COLORS, UI_COLORS, type NoteColor } from "@/utils/constants";
import { toast } from 'sonner';

interface NoteProps {
  id: string;
  initialX: number;
  initialY: number;
  content: string;
  color: NoteColor;
  upvotes?: number;
  isUpvoted?: boolean;
  zIndex?: number;
  onPositionChange?: (id: string, x: number, y: number) => void;
  onUpvote?: (id: string) => void;
  onContentChange?: (id: string, content: string) => void;
  onDelete?: (id: string) => void;
  onInteraction?: (id: string) => void; // For the "Bring to Front" feature
  isEditable?: boolean;   // Can this user move/edit this note? (Admin or Author)
  isAuthor?: boolean;     // Is this user the original author? (For content editing)
  isOwner?: boolean;      // Can this user delete this note? (Admin or Author)
  isLocked?: boolean;     // Is the board managed by someone else? (Visual indicator only)
  isBoardAdmin?: boolean; // Is the current user the Board Owner/Admin?
  isAnonymous?: boolean;  // Is the note currently anonymous?
  authorLabel?: string;   // Label to display (e.g. "ADMIN", "#1234")
  onToggleAnonymous?: (id: string) => void;
  isDimmed?: boolean;     // For search highlighting
}

export const Note: React.FC<NoteProps> = ({
  id,
  initialX,
  initialY,
  content,
  color,
  upvotes = 0,
  isUpvoted = false,
  zIndex = 1,
  onPositionChange,
  onUpvote,
  onContentChange,
  onDelete,
  onInteraction,
  isEditable = true,
  isAuthor = false,
  isOwner = false,
  isLocked = false,
  isBoardAdmin = false,
  isAnonymous = true,
  authorLabel,
  onToggleAnonymous,
  isDimmed = false,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(content);
  
  // Clean, high-precision motion values for freeform movement
  const x = useMotionValue(initialX);
  const y = useMotionValue(initialY);

  // Sync internal edit state when content prop changes, but ONLY if not actively editing
  useEffect(() => {
    if (!isEditing) {
      setEditValue(content);
    }
  }, [content, isEditing]);

  // Sync motion values when external props change (with smooth animation for bulk moves)
  useEffect(() => {
    // If the difference is significant, it's likely a bulk move (Entropy/Reorganize)
    const diffX = Math.abs(x.get() - initialX);
    const diffY = Math.abs(y.get() - initialY);

    if (diffX > 5 || diffY > 5) {
      animate(x, initialX, { type: "spring", stiffness: 100, damping: 20 });
      animate(y, initialY, { type: "spring", stiffness: 100, damping: 20 });
    } else {
      x.set(initialX);
      y.set(initialY);
    }
  }, [initialX, initialY, x, y]);

  const handleDragEnd = () => {
    if (!isEditable) return;
    onPositionChange?.(id, x.get(), y.get());
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (editValue !== content) {
      onContentChange?.(id, editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      handleBlur();
    }
    if (e.key === "Escape") {
      setEditValue(content);
      setIsEditing(false);
    }
  };

  return (
    <motion.div
      drag={(isEditable || isBoardAdmin) && !isEditing} 
      dragMomentum={false}
      dragElastic={0.1}
      dragPropagation={false}
      onDragEnd={handleDragEnd}
      onDragStart={(e) => {
        // Stop the canvas from seeing this drag
        // Note: Framer Motion types might trigger TS errors on stopPropagation if not cast correctly, 
        // but typically e is a PointerEvent or MouseEvent.
        (e as any).stopPropagation?.();
        onInteraction?.(id);
      }}
      onPointerDown={(e) => {
        // CRITICAL: This prevents the 'onPan' of the BoardCanvas from firing!
        e.stopPropagation();
        onInteraction?.(id);
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onInteraction?.(id);
      }}
      data-note-drag="true"
      style={{ 
        x, 
        y,
        zIndex,
        borderRadius: "var(--radius-paper)",
        backgroundColor: NOTE_COLORS[color],
        pointerEvents: isDimmed ? 'none' : 'auto' 
      }}
      initial={{ opacity: 0, rotate: (id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 4) - 2 }}
      animate={{ 
        opacity: isDimmed ? 0 : 1,
        filter: isDimmed ? 'grayscale(100%) blur(4px)' : 'none',
        rotate: isEditing ? 0 : undefined,
        scale: isDimmed ? 0.8 : 1
      }}
      whileHover={{ 
        rotate: 0, 
        scale: 1.02,
        boxShadow: "var(--shadow-floating)"
      }}
      whileDrag={{ 
        scale: 1.05, 
        rotate: 1,
        cursor: "grabbing"
      }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        absolute w-64 h-64 p-6 
        shadow-tactile 
        border-[0.5px] border-ink-primary/5 
        cursor-grab flex flex-col
        group
      `}
    >
      {/* Texture Overlay */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')]" />

      {/* Delete Button */}
      <AnimatePresence>
        {isHovered && !isEditing && isOwner && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.1, backgroundColor: '#ef4444' }}
            whileTap={{ scale: 0.9 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(id);
              toast.error('Note removed');
            }}
            className="absolute -top-2.5 -right-2.5 w-6 h-6 bg-ink-primary text-white flex items-center justify-center rounded-full shadow-tactile z-50 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>

      <div className="relative z-10 w-full flex-1 flex flex-col min-h-0">
        {isEditing && isEditable ? (
          <textarea
            autoFocus
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full h-full bg-transparent border-none outline-none resize-none text-ink-primary text-base leading-relaxed font-medium placeholder:text-ink-tertiary/50 premium-scroll pr-2"
            placeholder="Write your thought..."
            style={{ 
              overflowY: 'auto',
              wordBreak: 'break-word',
              overflowWrap: 'break-word'
            }}
          />
        ) : (
          <div className="relative w-full flex-1 overflow-hidden">
            <div 
              onClick={() => {
                if (!isEditable) return;
                setIsEditing(true);
                onInteraction?.(id);
              }}
              className={`w-full h-full text-ink-primary text-base leading-relaxed font-medium ${isEditable ? 'cursor-text' : 'cursor-default'} overflow-y-auto premium-scroll pr-2`}
              style={{
                wordBreak: 'break-word',
                overflowWrap: 'break-word',
                whiteSpace: 'pre-wrap'
              }}
            >
              {content || (isEditable ? (isAuthor ? "Draft your thought here..." : "Admin: Add content...") : "")}
            </div>
            {/* Subtle fade gradient for overflow indication */}
            {content && content.split('\n').length > 8 && (
              <div 
                className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
                style={{
                  background: `linear-gradient(to bottom, transparent 0%, ${NOTE_COLORS[color]} 100%)`
                }}
              />
            )}
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between pt-4 border-t-[0.5px] border-ink-primary/5 shrink-0 h-12">
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleAnonymous) {
                onToggleAnonymous(id);
                if (isAnonymous) {
                  toast.success("Identity public (ADMIN enabled)");
                } else {
                  toast.info("Identity hidden (Authored mode)");
                }
              }
            }}
            // Only Board Creator (Admin) can toggle identity
            disabled={!isOwner || !isBoardAdmin}
            className={`
              text-[10px] uppercase tracking-widest font-mono flex items-center gap-1.5
              ${(isOwner && isBoardAdmin) ? 'cursor-pointer hover:text-ink-primary transition-colors' : 'cursor-default text-ink-tertiary'}
            `}
            title={(isOwner && isBoardAdmin) ? "Toggle Public/Admin Identity" : undefined}
          >
            {isBoardAdmin && !isAnonymous && (
              <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-sm" />
            )}
            <span className={!isAnonymous && isBoardAdmin && isAuthor ? "text-purple-700 font-bold" : "text-ink-tertiary"}>
              {!isAnonymous && isBoardAdmin && isAuthor 
                ? "ADMIN" 
                : (isAuthor ? "AUTHORED" : (authorLabel || `#${id.slice(0, 4)}`))}
            </span>
          </button>
        </div>

        <motion.button 
          whileTap={isAuthor ? {} : { scale: 1.4 }}
          disabled={isAuthor}
          onClick={(e) => {
            e.stopPropagation();
            if (isAuthor) return;
            onUpvote?.(id);
            onInteraction?.(id);
          }}
          className={`group flex items-center gap-1.5 px-2 py-1 transition-colors ${isAuthor ? 'cursor-default opacity-50' : 'hover:bg-ink-primary/5'}`}
        >
          <Heart 
            className={`w-3.5 h-3.5 transition-all ${(isUpvoted && !isAuthor) ? '' : 'text-ink-tertiary group-hover:text-ink-secondary'}`} 
            style={{ 
              color: (isUpvoted && !isAuthor) ? UI_COLORS.heart : undefined, 
              fill: (isUpvoted && !isAuthor) ? UI_COLORS.heart : 'none' 
            }}
          />
          <span className={`text-[10px] font-bold tabular-nums ${(isUpvoted && !isAuthor) ? 'text-ink-primary' : 'text-ink-secondary'}`}>
            {upvotes}
          </span>
        </motion.button>
      </div>
    </motion.div>
  );
};
