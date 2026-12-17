import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  HelpCircle,
  Info,
  Loader2,
  Lock,
  Minus,
  Pencil,
  Sparkles,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GLOSSARY } from '../../config/glossary';
import type { CurrencyCode } from '../../types/business';
import { getCurrencySymbol } from '../../utils/formatters';
import { CountUpValue, MOTION_EASE } from '../motion';

/* ============================================================================
   1. Button — primary (Teal, 1 per screen!), secondary, ghost, destructive
   ============================================================================ */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'dark' | 'outline-light' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-display font-semibold rounded-[8px] border transition-all duration-150 active:scale-[0.985] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-[#13B8A6] focus-visible:outline-offset-2';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    // 7.46:1 contrast (#10131B on #13B8A6). Reserve strictly for ONE primary CTA per screen.
    primary: 'bg-[#13B8A6] text-[#10131B] border-[#13B8A6] hover:bg-[#0FA393] hover:border-[#0FA393]',
    dark: 'bg-[#10131B] text-white border-[#10131B] hover:bg-[#18243A] hover:border-[#18243A]',
    'outline-light': 'bg-transparent text-white border-white/25 hover:bg-white/10 hover:border-white/45',
    secondary: 'bg-white text-[#171B24] border-[#E7E9EE] hover:bg-[#F0F2F5] hover:border-[#CBD1DC]',
    ghost: 'bg-transparent text-[#575E6B] border-transparent hover:text-[#171B24] hover:bg-[#F0F2F5]',
    destructive: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA] hover:bg-[#FEE4E2]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3 text-[12.5px]',
    md: 'h-10 px-4 text-[14px]',
    lg: 'h-12 px-5 text-[14px]',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.75} aria-hidden="true" />}
      {children}
    </button>
  );
};

/* ============================================================================
   2. Form Inputs — Input, Select, DateField, CurrencyField, Textarea
   ============================================================================ */
interface FieldShellProps {
  id: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

const FieldShell: React.FC<FieldShellProps> = ({
  id,
  label,
  hint,
  error,
  required,
  children,
  className = '',
}) => (
  <div className={`flex flex-col gap-1.5 text-left ${className}`}>
    {label && (
      <label htmlFor={id} className="text-[14px] font-medium text-[#171B24] leading-[1.3]">
        {label}
        {required && (
          <span className="text-[#B42318] ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
    )}
    {children}
    {error ? (
      <p id={`${id}-err`} role="alert" className="text-[12px] text-[#B42318] leading-[1.4]">
        {error}
      </p>
    ) : hint ? (
      <p id={`${id}-hint`} className="text-[12px] text-[#575E6B] leading-[1.4]">
        {hint}
      </p>
    ) : null}
  </div>
);

const controlBaseClass = (hasError: boolean) =>
  `w-full h-10 px-3 rounded-[8px] border bg-white text-[14px] text-[#171B24] placeholder:text-[#6B7280] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 disabled:bg-[#ECEEF2] disabled:text-[#6B7280] disabled:cursor-not-allowed ${
    hasError ? 'border-[#B42318] focus:border-[#B42318]' : 'border-[#E7E9EE] hover:border-[#CBD1DC] focus:border-[#0B7A6F]'
  }`;

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Input: React.FC<InputProps> = ({
  id: providedId,
  label,
  hint,
  error,
  required,
  wrapperClassName = '',
  className = '',
  ...rest
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <input
        id={id}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`${controlBaseClass(Boolean(error))} ${className}`}
        {...rest}
      />
    </FieldShell>
  );
};

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
}

export const Select: React.FC<SelectProps> = ({
  id: providedId,
  label,
  hint,
  error,
  required,
  options,
  placeholder,
  wrapperClassName = '',
  className = '',
  ...rest
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <select
        id={id}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`${controlBaseClass(Boolean(error))} pr-8 ${className}`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
};

export interface DateFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const DateField: React.FC<DateFieldProps> = (props) => (
  <Input type="date" {...props} />
);

export interface CurrencyFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> {
  label?: string;
  hint?: string;
  error?: string;
  currency?: CurrencyCode;
  value: string | number;
  onChange: (value: string) => void;
  wrapperClassName?: string;
}

export const CurrencyField: React.FC<CurrencyFieldProps> = ({
  id: providedId,
  label,
  hint,
  error,
  required,
  currency = 'INR',
  value,
  onChange,
  wrapperClassName = '',
  className = '',
  placeholder = '0',
  ...rest
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  const symbol = getCurrencySymbol(currency).trim();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <div className="relative flex items-center">
        <span
          className="absolute left-3 text-[14px] font-medium text-[#575E6B] select-none pointer-events-none"
          aria-hidden="true"
        >
          {symbol}
        </span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          required={required}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={`${controlBaseClass(Boolean(error))} pl-8 ds-num ${className}`}
          {...rest}
        />
      </div>
    </FieldShell>
  );
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  id: providedId,
  label,
  hint,
  error,
  required,
  wrapperClassName = '',
  className = '',
  rows = 3,
  ...rest
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`w-full px-3 py-2 rounded-[8px] border bg-white text-[14px] text-[#171B24] placeholder:text-[#6B7280] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 disabled:bg-[#ECEEF2] disabled:text-[#6B7280] ${
          error ? 'border-[#B42318]' : 'border-[#E7E9EE] hover:border-[#CBD1DC] focus:border-[#0B7A6F]'
        } ${className}`}
        {...rest}
      />
    </FieldShell>
  );
};

/* ============================================================================
   3. Card — strictly 12px radius, 1px border, flat or subtle sm shadow
   ============================================================================ */
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'default' | 'subtle' | 'midnight';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  tone = 'default',
  padding = 'md',
  elevated = false,
  className = '',
  children,
  ...rest
}) => {
  const toneCls =
    tone === 'midnight'
      ? 'bg-[#10131B] text-white border-[#242A35]'
      : tone === 'subtle'
        ? 'bg-[#F9FAFB] text-[#171B24] border-[#E7E9EE]'
        : 'bg-white text-[#171B24] border-[#E7E9EE]';

  const padCls =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-8'
          : 'p-5 sm:p-6';

  const shadowCls = elevated ? 'ds-elevation-md' : tone === 'default' ? 'ds-elevation-sm' : '';

  return (
    <div
      className={`rounded-[12px] border text-left ${toneCls} ${padCls} ${shadowCls} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

/* ============================================================================
   4. Badge — provenance + status (always paired with colour-independent icon)
   ============================================================================ */
export type BadgeVariant =
  | 'entered'
  | 'calculated'
  | 'source'
  | 'estimate'
  | 'ai'
  | 'sample'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';

const BADGE_MAP: Record<
  BadgeVariant,
  { cls: string; Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; defaultLabel: string }
> = {
  entered: { cls: 'bg-[#F5F6F8] text-[#171B24] border-[#CBD1DC]', Icon: Pencil, defaultLabel: 'Entered by you' },
  calculated: { cls: 'bg-[#E6F8F5] text-[#0B7A6F] border-[#A7E6DC]', Icon: Calculator, defaultLabel: 'Calculated' },
  source: { cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]', Icon: Database, defaultLabel: 'From source' },
  estimate: { cls: 'bg-[#FDF6EC] text-[#8A4F0B] border-[#F3D19C]', Icon: Tag, defaultLabel: 'Estimate' },
  ai: { cls: 'bg-[#F3EFFE] text-[#5B3FA8] border-[#D8C9FA]', Icon: Sparkles, defaultLabel: 'AI explanation' },
  sample: { cls: 'bg-[#FDF6EC] text-[#8A4F0B] border-[#F3D19C]', Icon: AlertCircle, defaultLabel: 'Sample data' },
  success: { cls: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]', Icon: CheckCircle2, defaultLabel: 'Healthy' },
  warning: { cls: 'bg-[#FDF6EC] text-[#8A4F0B] border-[#F3D19C]', Icon: AlertTriangle, defaultLabel: 'Needs attention' },
  danger: { cls: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]', Icon: XCircle, defaultLabel: 'At risk' },
  info: { cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]', Icon: Info, defaultLabel: 'Info' },
  neutral: { cls: 'bg-[#F5F6F8] text-[#575E6B] border-[#E7E9EE]', Icon: Minus, defaultLabel: 'Neutral' },
};

export interface BadgeProps {
  variant?: BadgeVariant;
  children?: React.ReactNode;
  hideIcon?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  hideIcon = false,
  className = '',
}) => {
  const cfg = BADGE_MAP[variant];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border text-[11.5px] font-medium leading-[1.3] whitespace-nowrap shrink-0 ${cfg.cls} ${className}`}
    >
      {!hideIcon && <Icon className="w-3 h-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
      <span>{children ?? cfg.defaultLabel}</span>
    </span>
  );
};

/* ============================================================================
   5. Tooltip — accessible hover + focus plain-English definition
   ============================================================================ */
export interface TooltipProps {
  text: string;
  label?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({ text, label = 'What this means' }) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center justify-center w-5 h-5 rounded-[8px] text-[#575E6B] hover:text-[#171B24] hover:bg-[#F0F2F5] cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-60 max-w-[80vw] rounded-[8px] bg-[#10131B] text-white text-[12px] font-normal leading-[1.45] px-3 py-2 ds-elevation-md pointer-events-none text-left"
        >
          {text}
        </span>
      )}
    </span>
  );
};

/* ============================================================================
   6. MetricTile — label, optional glossary tooltip, tabular value, delta, provenance
   ============================================================================ */
export interface MetricTileProps {
  label: string;
  value: string;
  numericValue?: number | null;
  formatValue?: (n: number) => string;
  animateKey?: string;
  sparkline?: number[];
  onClick?: () => void;
  glossaryKey?: keyof typeof GLOSSARY;
  tooltip?: string;
  delta?: {
    label: string;
    direction: 'up' | 'down' | 'flat';
    /** Set true when an increase is bad (e.g. expenses) */
    invertColor?: boolean;
  } | null;
  deltaFallback?: string;
  provenance?: { variant: BadgeVariant; label?: string };
  subtext?: string;
  valueTone?: 'default' | 'positive' | 'negative' | 'warning';
  className?: string;
}

const MiniSparkline: React.FC<{ data: number[]; stroke: string }> = ({ data, stroke }) => {
  if (data.length < 2) return null;
  const w = 58;
  const h = 22;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * (w - 4) + 2;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const lastX = w - 2;
  const lastY = h - 3 - ((data[data.length - 1] - min) / span) * (h - 6);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true" className="shrink-0">
      <polyline points={pts} stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r="2" fill={stroke} />
    </svg>
  );
};

export const MetricTile: React.FC<MetricTileProps> = ({
  label,
  value,
  numericValue,
  formatValue,
  animateKey,
  sparkline,
  onClick,
  glossaryKey,
  tooltip,
  delta,
  deltaFallback,
  provenance,
  subtext,
  valueTone = 'default',
  className = '',
}) => {
  const tip = tooltip || (glossaryKey ? GLOSSARY[glossaryKey] : undefined);

  const valColor =
    valueTone === 'positive'
      ? 'text-[#067647]'
      : valueTone === 'negative'
        ? 'text-[#B42318]'
        : valueTone === 'warning'
          ? 'text-[#8A4F0B]'
          : 'text-[#10131B]';

  let deltaColor = 'text-[#575E6B]';
  let sparkStroke = '#13B8A6';
  let DeltaIcon = Minus;
  if (delta) {
    if (delta.direction === 'up') {
      DeltaIcon = ArrowUp;
      deltaColor = delta.invertColor ? 'text-[#B42318]' : 'text-[#067647]';
      sparkStroke = delta.invertColor ? '#B42318' : '#0B7A6F';
    } else if (delta.direction === 'down') {
      DeltaIcon = ArrowDown;
      deltaColor = delta.invertColor ? 'text-[#067647]' : 'text-[#B42318]';
      sparkStroke = delta.invertColor ? '#0B7A6F' : '#B42318';
    }
  }

  const interactiveCls = onClick ? 'ds-card-interactive cursor-pointer group' : '';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <Card
      padding="md"
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      className={`h-full flex flex-col justify-between gap-4 ${interactiveCls} ${className}`}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#575E6B]"
            onClick={(e) => {
              if (onClick && (e.target as HTMLElement).closest('button')) {
                e.stopPropagation();
              }
            }}
          >
            <span>{label}</span>
            {tip && <Tooltip text={tip} label={`Explain ${label}`} />}
          </span>
          {onClick && (
            <ArrowRight
              className="w-3.5 h-3.5 text-[#575E6B] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 transition-all duration-150 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className={`type-kpi ${valColor} break-words min-w-0`}>
            {animateKey && formatValue && typeof numericValue === 'number' && Number.isFinite(numericValue) ? (
              <CountUpValue value={numericValue} format={formatValue} sessionKey={animateKey} fallback={value} />
            ) : (
              value
            )}
          </div>
          {sparkline && sparkline.length >= 2 && <MiniSparkline data={sparkline} stroke={sparkStroke} />}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E7E9EE]">
        <div className="min-w-0">
          {delta ? (
            <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ds-num ${deltaColor}`}>
              <DeltaIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
              <span>{delta.label}</span>
              {subtext && <span className="font-normal text-[#575E6B] ml-0.5">{subtext}</span>}
            </span>
          ) : (
            <span className="text-[12px] text-[#575E6B]">{deltaFallback || subtext || '—'}</span>
          )}
        </div>
        {provenance && (
          <span className="text-[11.5px] font-medium text-[#575E6B] whitespace-nowrap">
            {provenance.label ?? BADGE_MAP[provenance.variant].defaultLabel}
          </span>
        )}
      </div>
    </Card>
  );
};

/* ============================================================================
   7. Tabs & SegmentedControl — horizontally scrollable, arrow-key nav
   ============================================================================ */
export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  locked?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  className = '',
}: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const groupId = useId();

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % items.length;
      refs.current[next]?.focus();
      onChange(items[next].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + items.length) % items.length;
      refs.current[prev]?.focus();
      onChange(items[prev].id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-1 border-b border-[#E7E9EE] overflow-x-auto no-scrollbar ${className}`}
    >
      {items.map((item, idx) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-3 font-display text-[13.5px] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              active
                ? 'text-[#10131B] font-semibold'
                : 'text-[#575E6B] font-medium hover:text-[#171B24]'
            }`}
          >
            {item.locked && <Lock className="w-3.5 h-3.5 text-[#575E6B]" strokeWidth={1.75} aria-hidden="true" />}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="text-[11.5px] ds-num px-1.5 py-0 rounded-[5px] bg-[#F0F2F5] text-[#575E6B]">
                {item.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={`tab-line-${groupId}`}
                transition={{ duration: 0.22, ease: MOTION_EASE }}
                className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#10131B]"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  className = '',
}: TabsProps<T>) {
  const groupId = useId();
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-1 rounded-[8px] bg-[#ECEEF2] border border-[#E7E9EE] overflow-x-auto no-scrollbar max-w-full ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-display text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              active ? 'text-[#10131B]' : 'text-[#575E6B] hover:text-[#171B24]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-bg-${groupId}`}
                transition={{ duration: 0.22, ease: MOTION_EASE }}
                className="absolute inset-0 rounded-[6px] bg-white border border-[#E7E9EE] ds-elevation-sm"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="relative z-10 text-[11.5px] ds-num text-[#575E6B]">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
   8. DataTable — sortable, sticky header, right-aligned numeric cols
   ============================================================================ */
export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  emptyMessage?: string;
  caption?: string;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No rows yet.',
  caption,
  className = '',
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return rows;
    const getter = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [rows, columns, sortKey, sortDir]);

  const toggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortKey(null);
    }
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-[12px] border border-[#E7E9EE] bg-white px-5 py-8 text-left text-[14px] text-[#575E6B]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`w-full overflow-x-auto rounded-[12px] border border-[#E7E9EE] bg-white ${className}`}>
      <table className="w-full border-collapse text-left">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-[#F9FAFB] border-b border-[#E7E9EE] sticky top-0 z-10">
          <tr>
            {columns.map((col) => {
              const isRight = col.align === 'right';
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#575E6B] whitespace-nowrap ${
                    isRight ? 'text-right' : 'text-left'
                  } ${col.className || ''}`}
                >
                  {col.sortable && col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#10131B] cursor-pointer ${
                        isRight ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.header}</span>
                      <ArrowUpDown className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E7E9EE]">
          {sortedRows.map((row, idx) => (
            <tr key={rowKey(row, idx)} className="hover:bg-[#F9FAFB] transition-colors">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 text-[14px] text-[#171B24] align-top ${
                    col.align === 'right' ? 'text-right ds-num whitespace-nowrap' : 'text-left'
                  } ${col.className || ''}`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ============================================================================
   9. Modal & Drawer — accessible, keyboard Escape closes
   ============================================================================ */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10131B]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className={`w-full ${maxWidthClass} rounded-[12px] bg-white border border-[#E7E9EE] ds-elevation-md overflow-hidden max-h-[90vh] flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E7E9EE]">
              <div className="text-left">
                <h2 id={titleId} className="ds-section-title text-[#10131B]">
                  {title}
                </h2>
                {description && <p className="text-[13.5px] text-[#575E6B] mt-1">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[#575E6B] hover:text-[#10131B] hover:bg-[#F0F2F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="px-6 py-5 overflow-y-auto text-left">{children}</div>
            {footer && (
              <div className="px-6 py-4 border-t border-[#E7E9EE] bg-[#F9FAFB] flex flex-wrap items-center justify-end gap-2">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  widthClass = 'max-w-md',
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#10131B]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: MOTION_EASE }}
            className={`w-full ${widthClass} h-full bg-white border-l border-[#E7E9EE] ds-elevation-md flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E7E9EE]">
              <div className="text-left">
                <h2 id={titleId} className="ds-section-title text-[#10131B]">
                  {title}
                </h2>
                {description && <p className="text-[12.5px] text-[#575E6B] mt-1">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[#575E6B] hover:text-[#10131B] hover:bg-[#F0F2F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 text-left">{children}</div>
            {footer && (
              <div className="px-6 py-4 border-t border-[#E7E9EE] bg-[#F9FAFB] flex items-center justify-end gap-2">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   10. Toast, EmptyState, Skeleton, ErrorState
   ============================================================================ */
export const Toast: React.FC<{ message: string | null; onDismiss?: () => void }> = ({
  message,
  onDismiss,
}) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 max-w-sm rounded-[8px] bg-[#10131B] text-white px-4 py-3 text-[14px] ds-elevation-md flex items-center justify-between gap-3 border border-[#242A35]"
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-[#A8B0BE] hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export interface EmptyStateProps {
  title: string;
  description: string;
  illustration?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'primary' | 'secondary' | 'dark';
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  illustration,
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  secondaryActionLabel,
  onSecondaryAction,
}) => (
  <Card padding="lg" className="text-left">
    <div className="flex flex-col sm:flex-row sm:items-center gap-6">
      {illustration && <div className="shrink-0 w-28 sm:w-32">{illustration}</div>}
      <div className="max-w-xl space-y-2">
        <h3 className="type-card text-[#10131B]">{title}</h3>
        <p className="text-[14px] text-[#575E6B] leading-[1.55]">{description}</p>
        {(actionLabel || secondaryActionLabel) && (
          <div className="pt-3 flex flex-wrap items-center gap-2">
            {actionLabel && onAction && (
              <Button variant={actionVariant} onClick={onAction}>
                {actionLabel}
              </Button>
            )}
            {secondaryActionLabel && onSecondaryAction && (
              <Button variant="ghost" onClick={onSecondaryAction}>
                {secondaryActionLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  </Card>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-6 w-full' }) => (
  <div className={`rounded-[8px] bg-[#E7E9EE] ${className}`} aria-hidden="true" />
);

export interface ErrorStateProps {
  title: string;
  reason?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ title, reason, onRetry }) => (
  <div
    role="alert"
    className="rounded-[12px] border border-[#FECDCA] bg-[#FEF3F2] p-5 text-left space-y-2"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="w-5 h-5 text-[#B42318] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
      <div className="space-y-1">
        <h3 className="text-[14px] font-semibold text-[#B42318]">{title}</h3>
        {reason && <p className="text-[14px] text-[#7A271A]">{reason}</p>}
        {onRetry && (
          <div className="pt-2">
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}
      </div>
    </div>
  </div>
);

/* ============================================================================
   11. ChartWrapper — finding title, period subtitle, provenance/source badge
   ============================================================================ */
export interface ChartWrapperProps {
  findingTitle: string;
  period?: string;
  source?: string;
  provenanceVariant?: BadgeVariant;
  action?: React.ReactNode;
  children: React.ReactNode;
  footnote?: string;
  className?: string;
}

export const ChartWrapper: React.FC<ChartWrapperProps> = ({
  findingTitle,
  period,
  source,
  provenanceVariant = 'calculated',
  action,
  children,
  footnote,
  className = '',
}) => (
  <Card padding="md" className={`space-y-4 ${className}`}>
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <h3 className="text-[16px] font-semibold text-[#10131B] leading-[1.35]">{findingTitle}</h3>
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#575E6B]">
          {period && <span>{period}</span>}
          {source && <Badge variant={provenanceVariant}>{source}</Badge>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    <div className="w-full min-w-0">{children}</div>
    {footnote && <p className="text-[12px] text-[#575E6B] pt-2 border-t border-[#E7E9EE]">{footnote}</p>}
  </Card>
);

/* ============================================================================
   12. Stepper — 5-step first-run progress (completed / current / locked)
   ============================================================================ */
export interface StepperStep {
  id: string;
  label: string;
  status: 'completed' | 'current' | 'locked';
  hint?: string;
  onClick?: () => void;
}

export const Stepper: React.FC<{ steps: StepperStep[]; className?: string }> = ({
  steps,
  className = '',
}) => (
  <nav aria-label="Setup progress" className={`w-full overflow-x-auto no-scrollbar ${className}`}>
    <ol className="grid grid-cols-5 min-w-[640px] gap-2">
      {steps.map((step, idx) => {
        const isDone = step.status === 'completed';
        const isCurrent = step.status === 'current';
        const isLocked = step.status === 'locked';
        const clickable = Boolean(step.onClick) && !isLocked;

        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={!clickable}
              onClick={step.onClick}
              aria-current={isCurrent ? 'step' : undefined}
              className={`w-full text-left rounded-[8px] border p-3 transition-colors duration-150 ${
                isCurrent
                  ? 'bg-[#10131B] text-white border-[#10131B]'
                  : isDone
                    ? 'bg-white text-[#171B24] border-[#E7E9EE] hover:border-[#CBD1DC]'
                    : 'bg-[#F9FAFB] text-[#575E6B] border-[#E7E9EE] opacity-80'
              } ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-[8px] text-[12px] font-semibold ds-num ${
                    isDone
                      ? 'bg-[#ECFDF3] text-[#067647]'
                      : isCurrent
                        ? 'bg-[#13B8A6] text-[#10131B]'
                        : 'bg-[#E7E9EE] text-[#575E6B]'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : isLocked ? (
                    <Lock className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span
                  className={`text-[12px] ${
                    isCurrent ? 'text-[#A8B0BE]' : isDone ? 'text-[#067647]' : 'text-[#575E6B]'
                  }`}
                >
                  {isDone ? 'Done' : isCurrent ? 'Next' : 'Locked'}
                </span>
              </div>
              <div className={`text-[12px] font-semibold leading-[1.3] ${isCurrent ? 'text-white' : 'text-[#171B24]'}`}>
                {step.label}
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  </nav>
);

/* ============================================================================
   13. InsightCard — max 2 lines visible + "See details" expand
   ============================================================================ */
export interface InsightCardProps {
  whatHappened: string;
  whyAndAction: string;
  badge?: { variant: BadgeVariant; label?: string };
  details?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  defaultExpanded?: boolean;
  className?: string;
}

export const InsightCard: React.FC<InsightCardProps> = ({
  whatHappened,
  whyAndAction,
  badge,
  details,
  actionLabel,
  onAction,
  defaultExpanded = false,
  className = '',
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <Card padding="md" className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <p className="text-[14px] font-semibold text-[#10131B] leading-[1.45] line-clamp-1">
          {whatHappened}
        </p>
        {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
      </div>

      <p className="text-[14px] text-[#575E6B] leading-[1.5] line-clamp-2">{whyAndAction}</p>

      {expanded && details && (
        <div className="pt-3 border-t border-[#E7E9EE] text-[14px] text-[#171B24] space-y-2 ds-enter">
          {details}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {details ? (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0B7A6F] hover:underline cursor-pointer"
          >
            <span>{expanded ? 'Hide details' : 'See details'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        ) : (
          <span />
        )}
        {actionLabel && onAction && (
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </Card>
  );
};

/* ============================================================================
   14. NextTabFooter & LockedStepCard
   ============================================================================ */
export const NextTabFooter: React.FC<{
  nextLabel: string;
  hint?: string;
  onNext: () => void;
}> = ({ nextLabel, hint, onNext }) => (
  <div className="pt-6 mt-8 border-t border-[#E7E9EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="text-left">
      <div className="ds-label text-[#575E6B]">Continue</div>
      {hint && <p className="text-[14px] text-[#575E6B] mt-0.5">{hint}</p>}
    </div>
    <Button variant="secondary" onClick={onNext}>
      <span>Next: {nextLabel}</span>
      <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
    </Button>
  </div>
);

export const LockedStepCard: React.FC<{
  title: string;
  reason: string;
  actionLabel: string;
  onAction: () => void;
}> = ({ title, reason, actionLabel, onAction }) => (
  <Card tone="subtle" padding="lg" className="text-left">
    <div className="max-w-xl space-y-2">
      <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#575E6B]">
        <Lock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        <span>Complete the previous step first</span>
      </div>
      <h3 className="text-[16px] font-semibold text-[#10131B]">{title}</h3>
      <p className="text-[14px] text-[#575E6B]">{reason}</p>
      <div className="pt-3">
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    </div>
  </Card>
);

export const SectionHeader: React.FC<{
  eyebrow?: string;
  title: string;
  description?: string;
  whyItMatters?: string;
  action?: React.ReactNode;
}> = ({ eyebrow, title, description, whyItMatters, action }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3">
    <div className="space-y-1 max-w-2xl text-left">
      {eyebrow && <p className="ds-label text-[#0B7A6F]">{eyebrow}</p>}
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        <h1 className="type-page text-[#10131B]">{title}</h1>
        {whyItMatters && <Tooltip text={whyItMatters} label={`About ${title}`} />}
      </div>
      {description && <p className="text-[14px] text-[#575E6B] leading-[1.5]">{description}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
  </div>
);
