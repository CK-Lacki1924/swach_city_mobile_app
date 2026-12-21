import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

/** True when the user has asked the OS to reduce motion: animations then stay still. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => mounted && setReduce(value));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/** A 0 → 1 → 0 value that repeats forever (e.g. a broom swaying), starting after `delay` ms */
export function useSwing(periodMs: number, { delay = 0, paused = false }: { delay?: number; paused?: boolean } = {}) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (paused) {
      value.setValue(0);
      return;
    }
    const half = { duration: periodMs / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true };
    const loop = Animated.loop(
      Animated.sequence([Animated.timing(value, { toValue: 1, ...half }), Animated.timing(value, { toValue: 0, ...half })]),
    );
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [value, periodMs, delay, paused]);
  return value;
}
