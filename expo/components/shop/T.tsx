import { Platform, Text as RNText, type TextProps, type TextStyle } from "react-native";

import { dirNow, useI18n } from "@/lib/shop/i18n";
import { cn } from "@/lib/utils";

const faces = { r: "font-body", m: "font-body-medium", b: "font-body-bold", d: "font-display" } as const;

// Arabic and Sorani read from the right; English flips the text direction, and a line that
// opens with a Latin brand name still anchors to its language's edge.
const stylesFor = (dir: "rtl" | "ltr"): { start: TextStyle; center: TextStyle } => ({
  start: Platform.OS === "web" ? { writingDirection: dir, textAlign: dir === "rtl" ? "right" : "left" } : { writingDirection: dir },
  center: { writingDirection: dir, textAlign: "center" },
});

export type TProps = TextProps & {
  /** r body, m medium, b bold (Vazirmatn); d display (Noto Kufi Arabic). */
  w?: keyof typeof faces;
  align?: "start" | "center";
};

/** The app's text: one face per weight (custom fonts have no synthetic bold on a phone). */
export function T({ w = "r", align = "start", className, style, ...props }: TProps) {
  useI18n(); // subscribes so direction and font follow a language switch
  const s = stylesFor(dirNow());
  return (
    <RNText
      className={cn("text-[15px] leading-[24px] text-foreground", faces[w], className)}
      style={[align === "center" ? s.center : s.start, style]}
      {...props}
    />
  );
}
