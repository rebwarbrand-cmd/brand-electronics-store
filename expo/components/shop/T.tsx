import { Platform, Text as RNText, type TextProps, type TextStyle } from "react-native";

import { cn } from "@/lib/utils";

const faces = { r: "font-body", m: "font-body-medium", b: "font-body-bold", d: "font-display" } as const;

// Arabic reads from the right even when a line opens with a Latin brand name or a number.
const start: TextStyle = Platform.OS === "web" ? { writingDirection: "rtl", textAlign: "right" } : { writingDirection: "rtl" };
const center: TextStyle = { writingDirection: "rtl", textAlign: "center" };

export type TProps = TextProps & {
  /** r body, m medium, b bold (Vazirmatn); d display (Noto Kufi Arabic). */
  w?: keyof typeof faces;
  align?: "start" | "center";
};

/** The app's text: one face per weight (custom fonts have no synthetic bold on a phone). */
export function T({ w = "r", align = "start", className, style, ...props }: TProps) {
  return (
    <RNText
      className={cn("text-[15px] leading-[24px] text-foreground", faces[w], className)}
      style={[align === "center" ? center : start, style]}
      {...props}
    />
  );
}
