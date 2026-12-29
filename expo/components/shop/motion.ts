import { useEffect } from "react";
import { cancelAnimation, Easing, type SharedValue, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";

/** A value that runs 0 → 1 forever (back and forth with `pingPong`); it rests at 0 under Reduce Motion. */
export function useLoop(duration: number, pingPong = true): SharedValue<number> {
  const t = useSharedValue(0);
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce) {
      t.value = 0;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration, easing: pingPong ? Easing.inOut(Easing.quad) : Easing.out(Easing.cubic) }), -1, pingPong);
    return () => cancelAnimation(t);
  }, [reduce, duration, pingPong, t]);
  return t;
}
