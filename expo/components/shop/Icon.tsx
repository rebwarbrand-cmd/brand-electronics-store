import { type SFSymbol, SymbolView } from "expo-symbols";
import type { ColorValue } from "react-native";

import { symbolProps } from "@/lib/symbols";

export function Icon({ name, size = 22, color }: { name: SFSymbol; size?: number; color: ColorValue }) {
  return <SymbolView {...symbolProps(name)} size={size} tintColor={color} />;
}
