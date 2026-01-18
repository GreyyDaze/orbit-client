export default function Loading() {
  return (
    <div className="h-screen w-full bg-canvas flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-ink-primary/10 border-t-ink-primary animate-spin rounded-full" />
        <p className="text-[10px] uppercase tracking-[0.2em] text-ink-tertiary">Loading Board...</p>
      </div>
    </div>
  );
}
