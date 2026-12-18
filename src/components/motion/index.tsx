import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

/**
 * Unified motion design system
 * Primary easing: cubic-bezier(0.22, 1, 0.36, 1)
 */
export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const MOTION_EASE_STANDARD: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const MOTION_EASE_CHART: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MOTION_DURATIONS = {
  fast: 0.16,
  micro: 0.16,
  hover: 0.18,
  page: 0.22,
  normal: 0.26,
  component: 0.26,
  card: 0.55,
  enter: 0.55,
  large: 0.75,
  chart: 0.55,
  donut: 0.65,
  hero: 0.75,
  heroVisual: 0.9,
  heroVideo: 0.9,
  line: 0.75,
  story: 0.55,
} as const;

const completedCountUps = new Set<string>();

export interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  duration?: number;
  className?: string;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  y = 16,
  duration = MOTION_DURATIONS.card,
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
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration, delay, ease: MOTION_EASE }}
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
  /** Animate immediately on mount instead of waiting for viewport scroll */
  immediate?: boolean;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  stagger = 0.08,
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
        : { whileInView: 'visible', viewport: { once: true, amount: 0.14 } })}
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
  y = 16,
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
          transition: { duration: MOTION_DURATIONS.card, ease: MOTION_EASE },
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: MOTION_DURATIONS.page, ease: MOTION_EASE }}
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
}

export const CountUpValue: React.FC<CountUpValueProps> = ({
  value,
  format,
  sessionKey,
  durationMs = 750,
  fallback = '—',
  animateOnChange = false,
}) => {
  const reduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(spanRef, { once: true, amount: 0.2 });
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

  useEffect(() => {
    if (!isValid) {
      setDisplay(fallback);
      return;
    }
    if (reduced) {
      completedCountUps.add(sessionKey);
      prevNumericRef.current = value;
      setDisplay(formatRef.current(value));
      return;
    }
    if (!animateOnChange && completedCountUps.has(sessionKey)) {
      prevNumericRef.current = value;
      setDisplay(formatRef.current(value));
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
      return;
    }

    let raf = 0;
    const start = performance.now();
    const runDuration = animateOnChange && completedCountUps.has(sessionKey) ? 550 : durationMs;
    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / runDuration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(formatRef.current(from + delta * eased));
      if (progress < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        completedCountUps.add(sessionKey);
        prevNumericRef.current = value;
        setDisplay(formatRef.current(value));
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [value, isValid, reduced, sessionKey, durationMs, fallback, inView, animateOnChange]);

  return <span ref={spanRef}>{display}</span>;
};
