"use client";

import React, { useRef, useState, useEffect } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";

interface BoardCanvasProps {
  children?: React.ReactNode;
  originElement?: React.ReactNode; // New prop for visual anchor
  onDoubleClick?: (x: number, y: number) => void;
  x?: any;
  y?: any;
}

export const BoardCanvas: React.FC<BoardCanvasProps> = ({ 
  children, 
  originElement,
  onDoubleClick,
  x: externalX,
  y: externalY
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [centerOffset, setCenterOffset] = useState({ x: 0, y: 0 });
  
  // Calculate center offset on mount (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCenterOffset({
        x: window.innerWidth / 2,
        y: (window.innerHeight - 64) / 2
      });
    }
  }, []);
  
  // Use external motion values if provided, else create internal ones
  const internalX = useMotionValue(0);
  const internalY = useMotionValue(0);
  const x = externalX || internalX;
  const y = externalY || internalY;

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    
    // Calculate click position relative to the canvas container
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Adjust for current pan offset
    const canvasX = clickX - x.get();
    const canvasY = clickY - y.get();

    onDoubleClick?.(canvasX, canvasY);
  };

  // Background position transformation for the grid
  // This ensures the grid pattern moves perfectly with the content
  const backgroundPosition = useTransform(
    [x, y],
    ([latestX, latestY]) => `${latestX}px ${latestY}px`
  );

  // Live coordinate display - shows where you are on the canvas relative to origin
  // When centered on origin (initial load), should show 0,0
  const coordDisplay = useTransform(
    [x, y],
    (values: number[]) => {
      // Calculate position relative to center (where origin is)
      const relativeX = -(values[0] - centerOffset.x);
      const relativeY = -(values[1] - centerOffset.y);
      return `COORD / ${Math.round(relativeX)}, ${Math.round(relativeY)}`;
    }
  );

  return (
    <motion.div 
      ref={canvasRef}
      className="relative w-full h-full overflow-hidden bg-canvas cursor-grab active:cursor-grabbing"
      onPan={(e, info) => {
        // Check if the pan originated from a Note element
        const target = (e as any).target as HTMLElement;
        if (target && target.closest('[data-note-drag]')) {
          // Ignore pan events that come from Notes
          return;
        }
        x.set(x.get() + info.delta.x);
        y.set(y.get() + info.delta.y);
      }}
    >
      {/* Interaction Layer for Double Click (Bottom-most layer) */}
      <div 
        className="absolute inset-0 w-full h-full"
        onDoubleClick={handleDoubleClick}
      />

      {/* The Dynamic Grid Layer (Always Fixed) */}
      <motion.div 
        style={{ backgroundPosition }}
        className="absolute inset-0 bg-grid-dots pointer-events-none"
      />

      {/* The Content Layer (Passive - moves based on x/y) */}
      <motion.div
        style={{ x, y }}
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        {/* Origin Marker */}
        {originElement && (
           <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 z-0">
             {originElement}
           </div>
        )}

        {/* Notes Layer */}
        <div className="relative w-full h-full">
          <div className="pointer-events-auto">
            {children}
          </div>
        </div>
      </motion.div>

      {/* Viewport UI */}
      <div className="absolute bottom-6 left-6 pointer-events-none z-50">
        <motion.div 
          className="px-3 py-1 bg-ink-primary/5 border-[0.5px] border-ink-primary/10 text-[10px] text-ink-tertiary tabular-nums font-mono"
        >
          {coordDisplay}
        </motion.div>
      </div>
    </motion.div>
  );
};
