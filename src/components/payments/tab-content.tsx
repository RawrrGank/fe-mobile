import { useEffect, useState, type ReactNode } from "react";
import { Animated } from "react-native";

import { useReduceMotion } from "./use-reduce-motion";

/** Isi tab muncul halus, bukan berganti mendadak. */
export function TabContent({ children }: { children: ReactNode }) {
  const reduce = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(opacity, { toValue: 1, duration: reduce ? 0 : 220, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [opacity, reduce]);

  return <Animated.View style={{ flexGrow: 1, gap: 14, opacity }}>{children}</Animated.View>;
}
