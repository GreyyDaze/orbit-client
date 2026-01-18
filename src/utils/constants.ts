export const NOTE_COLORS = {
  almond: "#fef3c7", // Amber-100
  clay: "#fee2e2",   // Red-100
  sage: "#dcfce7",   // Green-100
  sky: "#dbeafe",    // Blue-100
  pearl: "#f3e8ff",  // Purple-100
} as const;

export const UI_COLORS = {
  heart: "#ff5e3a", // Vibrant Coral/Orange
} as const;

export type NoteColor = keyof typeof NOTE_COLORS;

export const BACKEND_COLOR_MAP: Record<NoteColor, string> = {
  almond: "YELLOW",
  clay: "CREATIVE",
  sage: "FRESH",
  sky: "COOL",
  pearl: "ROYAL",
};

export const INV_COLOR_MAP: Record<string, NoteColor> = {
  YELLOW: "almond",
  CREATIVE: "clay",
  FRESH: "sage",
  COOL: "sky",
  ROYAL: "pearl",
};
