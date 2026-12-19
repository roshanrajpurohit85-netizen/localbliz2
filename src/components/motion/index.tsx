import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

/**
 * Restrained motion system (no bounce, GPU-only: transform, opacity, stroke-dashoffset).
 * - Entrances:      cubic-bezier(.16, 1, .3, 1)
 * - Moves:          cubic-bezier(.65, 0, .35, 1)
 * - Scroll reveals: cubic-bezier(.2, .8, .2, 1)
 */
export const MOTION_EASE_ENTER: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const MOTION_EASE_MOVE: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const MOTION_EASE_REVEAL: [number, number, number, number] = [0.2, 0.8, 0.2, 1];

export const MOTION_EASE = MOTION_EASE_ENTER;
export const MOTION_EASE_STANDARD = MOTION_EASE_ENTER;
export const MOTION_EASE_CHART = MOTION_EASE_ENTER;

export const MOTION_DURATIONS = {
  fast: 0.14,
  micro: 0.16,
  hover: 0.18,
  page: 0.2,
  tab: 0.22,
  normal: 0.22,
  component: 0.22,
  card: 0.24,
  enter: 0.24,
  reveal: 0.45,
  large: 0.42,
  chart: 1.1,
  donut: 1.0,
  waterfall: 1.25,
  countUp: 1.0,
  hero: 0.42,
  heroVisual: 0.9,
  heroVideo: 0.9,
  line: 1.15,
  story: 0.42,
} as const;

/** Exact cubic-bezier evaluator for cubic-bezier(.16, 1, .3, 1) count-up timing */
function evaluateEnterBezier(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const x1 = 0.16;
  const y1 = 1;
  const x2 = 0.3;
  const y2 = 1;
  const sampleX = (t: number) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleDX = (t: number) => (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;
  const sampleY = (t: number) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  let t = x;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(t) - x;
    if (Math.abs(err) < 1e-4) break;
    const d = sampleDX(t);
    if (Math.abs(d) < 1e-5) break;
    t = Math.max(0, Math.min(1, t - err / d));
  }
  return sampleY(t);
}

const completedCountUps = new Set<string>();

export interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  duration?: number;
  className?: string;
}

/** Scroll reveal intended for page sections only; plays once, then rests. */
export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  y = 16,
  duration = MOTION_DURATIONS.reveal,
  className = '',
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration, delay, ease: MOTION_EASE_REVEAL }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface StaggerGroupProps {
  children: React.ReactNode;
  stagger?: number;
  delayChildren?: number;
  className?: string;
  immediate?: boolean;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  stagger = 0.05,
  delayChildren = 0,
  className = '',
  immediate = false,
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      {...(immediate
        ? { animate: 'visible' }
        : { whileInView: 'visible', viewport: { once: true, amount: 0.12 } })}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger, delayChildren } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string; y?: number }> = ({
  children,
  className = '',
  y = 12,
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: MOTION_DURATIONS.enter, ease: MOTION_EASE_ENTER },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const PageTransition: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: MOTION_DURATIONS.page, ease: MOTION_EASE_ENTER }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface TabPanelProps {
  id: string;
  labelledBy: string;
  children: React.ReactNode;
  className?: string;
}

/** Opacity-only cross-fade tab panel used alongside URL-driven sliding underline Tabs. */
export const TabPanel: React.FC<TabPanelProps> = ({
  id,
  labelledBy,
  children,
  className = '',
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return (
      <div id={id} role="tabpanel" aria-labelledby={labelledBy} className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: MOTION_EASE_MOVE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface CountUpValueProps {
  value: number | null | undefined;
  format: (n: number) => string;
  sessionKey: string;
  durationMs?: number;
  fallback?: string;
  /** Smoothly animate from previous finite value whenever `value` changes */
  animateOnChange?: boolean;
  /** Called once the count-up reaches its final value (or immediately under reduced motion) */
  onComplete?: () => void;
}

export const CountUpValue: React.FC<CountUpValueProps> = ({
  value,
  format,
  sessionKey,
  durationMs = 1000,
  fallback = '—',
  animateOnChange = false,
  onComplete,
}) => {
  const reduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(spanRef, { once: true, amount: 0.1 });
  const isValid = typeof value === 'number' && Number.isFinite(value);
  const alreadyPlayed =
    typeof window === 'undefined' || !isValid || reduced || completedCountUps.has(sessionKey);

  const prevNumericRef = useRef<number>(alreadyPlayed && isValid ? value : 0);
  const [display, setDisplay] = useState<string>(() => {
    if (!isValid) return fallback;
    return format(alreadyPlayed ? value : 0);
  });
  const formatRef = useRef(format);
  formatRef.current = format;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isValid) {
      setDisplay(fallback);
      onCompleteRef.current?.();
      return;
    }
    if (reduced) {
      completedCountUps.add(sessionKey);
      prevNumericRef.current = value;
      setDisplay(formatRef.current(value));
      onCompleteRef.current?.();
      return;
    }
    if (!animateOnChange && completedCountUps.has(sessionKey)) {
      prevNumericRef.current = value;
      setDisplay(formatRef.current(value));
      onCompleteRef.current?.();
      return;
    }
    if (!inView && !completedCountUps.has(sessionKey)) {
      return;
    }

    const from = animateOnChange && completedCountUps.has(sessionKey) ? prevNumericRef.current : 0;
    const delta = value - from;
    if (delta === 0) {
      completedCountUps.add(sessionKey);
      setDisplay(formatRef.current(value));
      onCompleteRef.current?.();
      return;
    }

    let raf = 0;
    const start = performance.now();
    const runDuration = animateOnChange && completedCountUps.has(sessionKey) ? 600 : durationMs;
    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / runDuration);
      const eased = evaluateEnterBezier(progress);
      setDisplay(formatRef.current(from + delta * eased));
      if (progress < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        completedCountUps.add(sessionKey);
        prevNumericRef.current = value;
        setDisplay(formatRef.current(value));
        onCompleteRef.current?.();
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [value, isValid, reduced, sessionKey, durationMs, fallback, inView, animateOnChange]);

  return (
    <span ref={spanRef} className="tabular-nums">
      {display}
    </span>
  );
};
