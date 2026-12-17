import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, Sparkles, XCircle } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'teal' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-[8px] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13B8A6] focus-visible:ring-offset-2 active:scale-[0.99]';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#10131B] text-white hover:bg-[#18243A] border border-transparent',
    secondary: 'bg-white text-[#171B24] border border-[#E7E9EE] hover:bg-[#F5F6F8] hover:border-slate-300',
    teal: 'bg-[#13B8A6] text-[#10131B] hover:bg-[#0FA393] border border-transparent',
    ghost: 'bg-transparent text-[#575E6B] hover:text-[#171B24] hover:bg-[#F5F6F8] border border-transparent',
    danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs',
    md: 'h-10 px-4 text-xs sm:text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export interface SurfaceCardProps {
  surface?: 'light' | 'muted' | 'obsidian';
  radius?: 'md' | 'lg';
  padding?: 'sm' | 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  surface = 'light',
  radius = 'md',
  padding = 'md',
  className = '',
  children,
}) => {
  const surfaceClass =
    surface === 'obsidian'
      ? 'bg-[#10131B] text-white border border-white/10'
      : surface === 'muted'
        ? 'bg-[#F5F6F8] text-[#171B24] border border-[#E7E9EE]'
        : 'bg-white text-[#171B24] border border-[#E7E9EE] elevation-1';
  const radiusClass = radius === 'lg' ? 'rounded-[12px]' : 'rounded-[12px]';
  const padClass = padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6 sm:p-8' : 'p-5 sm:p-6';

  return (
    <div className={`${surfaceClass} ${radiusClass} ${padClass} ${className}`}>
      {children}
    </div>
  );
};

export interface MetricSparkCardProps {
  label: string;
  value: string;
  sublabel: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'teal';
  sparkValues?: number[];
}

export const MetricSparkCard: React.FC<MetricSparkCardProps> = ({
  label,
  value,
  sublabel,
  tone = 'neutral',
  sparkValues,
}) => {
  const valColor =
    tone === 'positive' || tone === 'teal'
      ? 'text-[#0B7A6F]'
      : tone === 'negative'
        ? 'text-red-700'
        : 'text-[#171B24]';

  const strokeColor =
    tone === 'negative' ? '#DC2626' : '#13B8A6';

  const hasSpark = Array.isArray(sparkValues) && sparkValues.length >= 2;
  let pathD = '';
  if (hasSpark) {
    const min = Math.min(...sparkValues);
    const max = Math.max(...sparkValues);
    const span = max - min || 1;
    const pts = sparkValues.map((v, i) => {
      const x = (i / (sparkValues.length - 1)) * 76 + 2;
      const y = 28 - ((v - min) / span) * 22 - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    });
    pathD = pts.join(' ');
  }

  return (
    <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-5 elevation-1 flex flex-col justify-between gap-3 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#575E6B] truncate">{label}</div>
          <div className={`mt-1.5 font-mono-num text-2xl font-bold tracking-tight ${valColor}`}>
            {value}
          </div>
        </div>
        {hasSpark && (
          <svg
            width="80"
            height="32"
            viewBox="0 0 80 32"
            fill="none"
            className="shrink-0 mt-1"
            aria-hidden="true"
          >
            <path
              d={pathD}
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <div className="text-xs text-[#575E6B] font-mono-num truncate">{sublabel}</div>
    </div>
  );
};

export interface StatusLabelProps {
  tone: 'positive' | 'warning' | 'critical' | 'ai' | 'neutral';
  label: string;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ tone, label }) => {
  const cfg = {
    positive: {
      cls: 'text-emerald-800 bg-emerald-50 border-emerald-200/80',
      Icon: CheckCircle2,
    },
    warning: {
      cls: 'text-amber-900 bg-[#E7A85C]/15 border-[#E7A85C]/40',
      Icon: AlertCircle,
    },
    critical: {
      cls: 'text-red-800 bg-red-50 border-red-200/80',
      Icon: XCircle,
    },
    ai: {
      cls: 'text-[#4C1D95] bg-[#B9A0F5]/20 border-[#B9A0F5]/45',
      Icon: Sparkles,
    },
    neutral: {
      cls: 'text-[#171B24] bg-[#F5F6F8] border-[#E7E9EE]',
      Icon: Info,
    },
  }[tone];

  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] border text-[11px] font-semibold whitespace-nowrap shrink-0 ${cfg.cls}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

export interface EmptyStateCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-8 text-center max-w-lg mx-auto space-y-3">
    <div className="w-10 h-10 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] flex items-center justify-center mx-auto text-[#0B7A6F]">
      <Icon className="w-5 h-5" />
    </div>
    <h3 className="font-display font-bold text-base text-[#171B24]">{title}</h3>
    <p className="text-xs sm:text-sm text-[#575E6B] leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <div className="pt-2">
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);

export interface MotionRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const MotionReveal: React.FC<MotionRevealProps> = ({
  children,
  delay = 0,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.36, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface ModuleIntroHeaderProps {
  eyebrow: string;
  title: string;
  whatItIs: string;
  whyUseIt?: string;
  action?: React.ReactNode;
}

export const ModuleIntroHeader: React.FC<ModuleIntroHeaderProps> = ({
  eyebrow,
  title,
  whatItIs,
  whyUseIt,
  action,
}) => (
  <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-5 sm:p-6 elevation-1 flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div className="space-y-1.5 max-w-3xl">
      <div className="text-xs font-semibold text-[#0B7A6F]">{eyebrow}</div>
      <h2 className="type-page-heading text-[#10131B]">{title}</h2>
      <p className="text-sm text-[#171B24] leading-relaxed">{whatItIs}</p>
      {whyUseIt && (
        <p className="text-xs text-[#575E6B] leading-relaxed">
          <span className="font-semibold text-[#171B24]">Why this helps: </span>
          {whyUseIt}
        </p>
      )}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
  </div>
);
