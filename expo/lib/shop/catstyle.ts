import type { SFSymbol } from "expo-symbols";

/**
 * The visual identity of a section: its jewel gradient and symbol.
 * Sections are data — the server can invent new ones — so unknown ids fall
 * back to a palette picked by id hash instead of breaking the design.
 */
export type CatStyle = { colors: [string, string]; icon: SFSymbol };

const known: Record<string, CatStyle> = {
  offers: { colors: ["#0c3527", "#16a34a"], icon: "flame.fill" },
  tv: { colors: ["#3730a3", "#6366f1"], icon: "tv" },
  fridges: { colors: ["#155e75", "#22c3e6"], icon: "refrigerator" },
  laundry: { colors: ["#1e40af", "#60a5fa"], icon: "washer" },
  cookers: { colors: ["#9a3412", "#fb8c3c"], icon: "stove" },
  ovens: { colors: ["#881337", "#fb7185"], icon: "oven" },
  dishwashers: { colors: ["#6b21a8", "#c084fc"], icon: "dishwasher" },
};

const fallbackPalette: [string, string][] = [
  ["#0f766e", "#2dd4bf"],
  ["#a16207", "#facc15"],
  ["#be185d", "#f472b6"],
  ["#334155", "#94a3b8"],
  ["#7c2d12", "#fdba74"],
];

export function categoryStyle(id: string): CatStyle {
  const hit = known[id];
  if (hit) return hit;
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash + id.charCodeAt(i) * (i + 1)) | 0;
  return { colors: fallbackPalette[Math.abs(hash) % fallbackPalette.length], icon: "square.grid.2x2" };
}
