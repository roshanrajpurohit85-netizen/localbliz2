import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const MOTION_EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1];

export const MOTION_DURATIONS = {
  micro: 0.15,
  component: 0.22,
  page: 0.28,
  story: 0.56,
} as const;

// Tracks KPI animations that have already played in the current browser session
const completedCountUps = new Set<string>();

export interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/**
 * Selective scroll-triggered reveal for editorial/landing bands.
 * Uses compositor-only opacity + transform and honours prefers-reduced-motion.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  y = 14,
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
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: MOTION_DURATIONS.story, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface StaggerGroupProps {
  children: React.ReactNode;
  stagger?: number;
  className?: string;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  stagger = 0.045,
  className = '',
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.44, ease: MOTION_EASE },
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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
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
}

/**
 * Animates a KPI numeric figure once per browser session for a given sessionKey.
 * Skips immediately on revisits, SSR, non-finite values, or prefers-reduced-motion.
 */
export const CountUpValue: React.FC<CountUpValueProps> = ({
  value,
  format,
  sessionKey,
  durationMs = 540,
  fallback = '—',
}) => {
  const reduced = useReducedMotion();
  const isValid = typeof value === 'number' && Number.isFinite(value);
  const alreadyPlayed =
    typeof window === 'undefined' || !isValid || reduced || completedCountUps.has(sessionKey);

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
    if (reduced || completedCountUps.has(sessionKey) || value === 0) {
      completedCountUps.add(sessionKey);
      setDisplay(formatRef.current(value));
      return;
    }

    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(formatRef.current(value * eased));
      if (progress < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        completedCountUps.add(sessionKey);
        setDisplay(formatRef.current(value));
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [value, isValid, reduced, sessionKey, durationMs, fallback]);

  return <>{display}</>;
};
