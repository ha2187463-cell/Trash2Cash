import { useEffect, useMemo, useState } from 'react';

export function AnimatedValue({ value = 0, formatter = (next) => next.toLocaleString() }) {
  const target = useMemo(() => Number(value) || 0, [value]);
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    let frameId = 0;
    let startTime = 0;
    const from = display;
    const duration = 700;

    const tick = (timestamp) => {
      if (!startTime) {
        startTime = timestamp;
      }
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (target - from) * eased);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [target]);

  return formatter(display);
}
