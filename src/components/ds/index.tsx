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
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GLOSSARY } from '../../config/glossary';
import type { CurrencyCode } from '../../types/business';
import { getCurrencySymbol } from '../../utils/formatters';
import { CountUpValue, MOTION_DURATIONS, MOTION_EASE } from '../motion';

/* ============================================================================
   1. Button — primary (Teal, 1 per screen!), secondary, ghost, destructive
   ============================================================================ */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'primary-bright' | 'secondary' | 'dark' | 'outline-light' | 'ghost' | 'destructive';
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
    'inline-flex items-center justify-center gap-2 font-medium rounded-[8px] border transition-[transform,background-color,border-color,color,box-shadow] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[2px] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-[#16B8A6] focus-visible:outline-offset-2';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#006B5F] text-white border-[#006B5F] font-medium hover:bg-[#00574D] hover:border-[#00574D] hover:shadow-[0_6px_16px_rgba(0,107,95,0.22)]',
    'primary-bright':
      'bg-[#16B8A6] text-[#00201C] border-[#16B8A6] font-semibold hover:bg-[#1BC4B1] hover:border-[#1BC4B1] hover:shadow-[0_8px_20px_rgba(22,184,166,0.28)]',
    dark: 'bg-[#0C1420] text-[#F5F6F2] border-[#0C1420] font-medium hover:bg-[#182538] hover:border-[#182538]',
    'outline-light':
      'bg-[#111C2B]/70 text-[#F5F6F2] border-[#26313D] hover:bg-[#182538] hover:border-[#3A4A5C]',
    secondary:
      'bg-white text-[#17222D] border-[#D5D9D2] hover:bg-[#F5F6F2] hover:border-[#C2C8BE]',
    ghost:
      'bg-transparent text-[#545F6C] border-transparent hover:text-[#17222D] hover:bg-[#EAECE6] hover:translate-y-0',
    destructive:
      'bg-[#FDECEC] text-[#BA1A1A] border-[#F2C6C6] hover:bg-[#FADADA]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-[13px]',
    md: 'h-10 px-4 text-[14px]',
    lg: 'h-11 px-5 text-[14.5px]',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.5} aria-hidden="true" />}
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
      <label htmlFor={id} className="text-[13.5px] font-medium text-[#17222D] leading-[1.3]">
        {label}
        {required && (
          <span className="text-[#C45C58] ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
    )}
    {children}
    {error ? (
      <p id={`${id}-err`} role="alert" className="text-[12.5px] text-[#9F3C38] leading-[1.4]">
        {error}
      </p>
    ) : hint ? (
      <p id={`${id}-hint`} className="text-[12.5px] text-[#566374] leading-[1.4]">
        {hint}
      </p>
    ) : null}
  </div>
);

const controlBaseClass = (hasError: boolean) =>
  `w-full min-h-[42px] h-[42px] px-3.5 rounded-[8px] border bg-[#F5F6F2]/70 text-[14px] text-[#17222D] placeholder:text-[#687586] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#16B8A6]/25 disabled:bg-[#EAECE6] disabled:text-[#687586] disabled:cursor-not-allowed ${
    hasError
      ? 'border-[#BA1A1A] focus:border-[#BA1A1A]'
      : 'border-[#D5D9D2] hover:border-[#BFC6BC] focus:border-[#006B5F]'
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
          className="absolute left-3.5 text-[14px] font-medium text-[#687586] select-none pointer-events-none"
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
        className={`w-full px-3.5 py-2.5 rounded-[8px] border bg-[#F5F6F2]/70 text-[14px] text-[#17222D] placeholder:text-[#687586] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#16B8A6]/25 disabled:bg-[#EAECE6] disabled:text-[#687586] ${
          error ? 'border-[#BA1A1A]' : 'border-[#D5D9D2] hover:border-[#BFC6BC] focus:border-[#006B5F]'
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
      ? 'bg-[#0C1420] text-[#F5F6F2] border-[#26313D]'
      : tone === 'subtle'
        ? 'bg-[#EAECE6] text-[#17222D] border-[#E2E5DF]'
        : 'bg-white text-[#17222D] border-[#E2E5DF]';

  const padCls =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-8'
          : 'p-5 sm:p-6';

  const shadowCls = elevated ? 'ds-elevation-md' : 'ds-elevation-sm';

  return (
    <div
      className={`rounded-[16px] border text-left ${toneCls} ${padCls} ${shadowCls} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

/* ============================================================================
   4. Badge — quiet unboxed inline label (no bordered pills)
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
  entered: { cls: 'text-[#566374]', Icon: Pencil, defaultLabel: 'Entered by you' },
  calculated: { cls: 'text-[#0C7A6E]', Icon: Calculator, defaultLabel: 'Calculated' },
  source: { cls: 'text-[#172538]', Icon: Database, defaultLabel: 'From source' },
  estimate: { cls: 'text-[#8F5A16]', Icon: Tag, defaultLabel: 'Estimate' },
  ai: { cls: 'text-[#0C7A6E]', Icon: Sparkles, defaultLabel: 'AI explanation' },
  sample: { cls: 'text-[#8F5A16]', Icon: AlertCircle, defaultLabel: 'Sample data' },
  success: { cls: 'text-[#168B72]', Icon: CheckCircle2, defaultLabel: 'Healthy' },
  warning: { cls: 'text-[#8F5A16]', Icon: AlertTriangle, defaultLabel: 'Needs attention' },
  danger: { cls: 'text-[#9F3C38]', Icon: XCircle, defaultLabel: 'At risk' },
  info: { cls: 'text-[#172538]', Icon: Info, defaultLabel: 'Info' },
  neutral: { cls: 'text-[#566374]', Icon: Minus, defaultLabel: 'Neutral' },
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
      className={`inline-flex items-center gap-1 text-[13px] font-medium leading-[1.3] whitespace-nowrap shrink-0 ${cfg.cls} ${className}`}
    >
      {!hideIcon && <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />}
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
        className="inline-flex items-center justify-center w-5 h-5 rounded-[6px] text-[#687586] hover:text-[#17222D] hover:bg-[#EEF1EE] cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 2 }}
            transition={{ duration: 0.15, ease: MOTION_EASE }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-60 max-w-[80vw] rounded-[8px] bg-[#0C1420] text-[#F5F6F2] text-[12px] font-normal leading-[1.45] px-3 py-2 ds-elevation-md pointer-events-none text-left border border-[#26313D]"
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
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
      ? 'text-[#168B72]'
      : valueTone === 'negative'
        ? 'text-[#9F3C38]'
        : valueTone === 'warning'
          ? 'text-[#8F5A16]'
          : 'text-[#17222D]';

  let deltaColor = 'text-[#566374]';
  let sparkStroke = '#16B8A6';
  let DeltaIcon = Minus;
  if (delta) {
    if (delta.direction === 'up') {
      DeltaIcon = ArrowUp;
      deltaColor = delta.invertColor ? 'text-[#9F3C38]' : 'text-[#168B72]';
      sparkStroke = delta.invertColor ? '#C45C58' : '#16B8A6';
    } else if (delta.direction === 'down') {
      DeltaIcon = ArrowDown;
      deltaColor = delta.invertColor ? 'text-[#168B72]' : 'text-[#9F3C38]';
      sparkStroke = delta.invertColor ? '#16B8A6' : '#C45C58';
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      className={`h-full min-h-[126px] flex flex-col justify-between gap-3 p-6 rounded-[16px] border border-[#E2E5DF] bg-white ds-elevation-sm text-left card-lifted-hover ${
        onClick ? 'cursor-pointer group' : ''
      } ${className}`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#566374]"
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
              className="w-4 h-4 text-[#687586] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shrink-0"
              strokeWidth={1.6}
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          {delta ? (
            <span className={`inline-flex items-center gap-1 text-[13px] font-medium ds-num ${deltaColor}`}>
              <DeltaIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{delta.label}</span>
              {subtext && <span className="font-normal text-[#566374] ml-0.5">{subtext}</span>}
            </span>
          ) : (
            <span className="text-[13px] text-[#566374]">{deltaFallback || subtext || '—'}</span>
          )}
        </div>
        {provenance && (
          <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] font-medium text-[#687586] whitespace-nowrap">
            {provenance.label ?? BADGE_MAP[provenance.variant].defaultLabel}
          </span>
        )}
      </div>
    </div>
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
      className={`flex items-center gap-1 border-b border-[#E3E8E3] overflow-x-auto no-scrollbar ${className}`}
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
            className={`relative inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-3 font-sans text-[14px] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              active
                ? 'text-[#17222D] font-semibold'
                : 'text-[#566374] font-medium hover:text-[#17222D]'
            }`}
          >
            {item.locked && <Lock className="w-3.5 h-3.5 text-[#687586]" strokeWidth={1.5} aria-hidden="true" />}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="font-mono text-[11.5px] ds-num text-[#687586]">({item.count})</span>
            )}
            {active && (
              <motion.span
                layoutId={`tab-line-${groupId}`}
                transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                className="absolute left-0 right-0 bottom-0 h-[2px] rounded-t-[1px] bg-[#0C1420]"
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
      className={`inline-flex items-center p-1 rounded-[10px] bg-[#EEF1EE] border border-[#E3E8E3] overflow-x-auto no-scrollbar max-w-full ${className}`}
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
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] font-sans text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              active ? 'text-[#17222D]' : 'text-[#566374] hover:text-[#17222D]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-bg-${groupId}`}
                transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                className="absolute inset-0 rounded-[7px] bg-white border border-[#E3E8E3] ds-elevation-sm"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="relative z-10 font-mono text-[11px] ds-num text-[#687586]">({item.count})</span>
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
  onRowClick?: (row: T) => void;
  selectedRowKey?: string | null;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No rows yet.',
  caption,
  className = '',
  onRowClick,
  selectedRowKey,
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
      <div className="rounded-[14px] border border-[#E3E8E3] bg-white px-5 py-6 text-left text-[14.5px] text-[#566374]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: MOTION_DURATIONS.card, ease: MOTION_EASE }}
      className={`w-full overflow-x-auto rounded-[16px] border border-[#E2E5DF] bg-white ds-elevation-sm ${className}`}
    >
      <table className="w-full border-collapse text-left">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-[#F8F9F6] border-b border-[#E2E5DF] sticky top-0 z-10">
          <tr>
            {columns.map((col) => {
              const isRight = col.align === 'right';
              const isSortable = Boolean(col.sortValue) && col.sortable !== false;
              const isSorted = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={isSorted ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`px-5 py-3.5 font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#545F6C] whitespace-nowrap ${
                    isRight ? 'text-right' : 'text-left'
                  } ${col.className || ''}`}
                >
                  {isSortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#17222D] cursor-pointer ${
                        isRight ? 'flex-row-reverse' : ''
                      } ${isSorted ? 'text-[#0C7A6E]' : ''}`}
                    >
                      <span>{col.header}</span>
                      <ArrowUpDown className="w-3 h-3" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E3E8E3]">
          {sortedRows.map((row, idx) => {
            const key = rowKey(row, idx);
            const selected = selectedRowKey !== null && selectedRowKey !== undefined && key === selectedRowKey;
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                aria-selected={onRowClick ? selected : undefined}
                className={`transition-colors duration-150 ${
                  selected ? 'bg-[#EDFAF7]' : 'hover:bg-[#F5F6F2]/70'
                } ${onRowClick ? 'cursor-pointer' : ''}`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-[14.5px] text-[#17222D] align-top ${
                      col.align === 'right' ? 'text-right ds-num whitespace-nowrap' : 'text-left'
                    } ${col.className || ''}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </motion.div>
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
          transition={{ duration: MOTION_DURATIONS.fast, ease: MOTION_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0C1420]/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
            className={`w-full ${maxWidthClass} rounded-[18px] bg-white border border-[#E3E8E3] ds-elevation-md overflow-hidden max-h-[90vh] flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E3E8E3]">
              <div className="text-left">
                <h2 id={titleId} className="ds-section-title text-[#17222D]">
                  {title}
                </h2>
                {description && <p className="text-[13.5px] text-[#566374] mt-1">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[#687586] hover:text-[#17222D] hover:bg-[#EEF1EE] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="px-6 py-5 overflow-y-auto text-left">{children}</div>
            {footer && (
              <div className="px-6 py-4 border-t border-[#E3E8E3] bg-[#F5F6F2] flex flex-wrap items-center justify-end gap-2">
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
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#0C1420]/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
            className={`w-full ${widthClass} h-full bg-white ds-elevation-md flex flex-col border-l border-[#E3E8E3]`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E3E8E3]">
              <div className="text-left">
                <h2 id={titleId} className="ds-section-title text-[#17222D]">
                  {title}
                </h2>
                {description && <p className="text-[13px] text-[#566374] mt-1">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[#687586] hover:text-[#17222D] hover:bg-[#EEF1EE] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 text-left">{children}</div>
            {footer && (
              <div className="px-6 py-4 border-t border-[#E3E8E3] bg-[#F5F6F2] flex items-center justify-end gap-2">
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
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, x: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 max-w-sm rounded-[12px] bg-[#0C1420] text-[#F5F6F2] px-4 py-3 text-[14px] ds-elevation-md flex items-center justify-between gap-3 border border-[#22354A]"
        >
          <span>{message}</span>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="text-[#AEBBC8] hover:text-white cursor-pointer shrink-0 transition-colors duration-[160ms]"
            >
              <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export interface EmptyStateProps {
  title: string;
  description: string;
  /** @deprecated Illustrations are omitted for restraint. */
  illustration?: React.ReactNode;
  action?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'primary' | 'secondary' | 'dark';
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  secondaryActionLabel,
  onSecondaryAction,
}) => (
  <div className="rounded-[16px] border border-[#E3E8E3] bg-white px-6 py-8 text-left space-y-2 ds-elevation-sm">
    <h3 className="type-card text-[#17222D]">{title}</h3>
    <p className="type-body text-[#566374]">{description}</p>
    {(action || (actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction)) && (
      <div className="pt-2 flex flex-wrap items-center gap-2.5">
        {action}
        {!action && actionLabel && onAction && (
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
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-6 w-full' }) => (
  <div className={`rounded-[8px] bg-[#E8EEEA] ${className}`} aria-hidden="true" />
);

export interface ErrorStateProps {
  title: string;
  reason?: string;
  onRetry?: () => void;
  action?: React.ReactNode;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ title, reason, onRetry, action }) => (
  <div
    role="alert"
    className="rounded-[14px] border border-[#ECC5C0] bg-[#F9E8E5] px-5 py-4 text-left space-y-1.5"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="w-4 h-4 text-[#9F3C38] shrink-0 mt-1" strokeWidth={1.6} aria-hidden="true" />
      <div className="space-y-1">
        <h3 className="text-[15px] font-semibold text-[#9F3C38]">{title}</h3>
        {reason && <p className="text-[13.5px] text-[#7E2F2C]">{reason}</p>}
        {(action || onRetry) && (
          <div className="pt-1.5 flex flex-wrap items-center gap-2">
            {action}
            {!action && onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  </div>
);

/* ============================================================================
   11. ChartWrapper — open editorial framing with finding title & provenance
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
  <section className={`rounded-[16px] border border-[#E3E8E3] bg-white p-5 sm:p-6 ds-elevation-sm space-y-4 text-left ${className}`}>
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
      <div className="space-y-1 min-w-0">
        <h3 className="type-card text-[#17222D]">{findingTitle}</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#566374]">
          {period && <span className="font-mono text-[11.5px]">{period}</span>}
          {source && <Badge variant={provenanceVariant}>{source}</Badge>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    <div className="w-full min-w-0">{children}</div>
    {footnote && <p className="text-[12.5px] text-[#566374]">{footnote}</p>}
  </section>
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
              className={`w-full text-left rounded-[12px] border p-3.5 transition-colors duration-150 ${
                isCurrent
                  ? 'bg-[#0C1420] text-[#F5F6F2] border-[#0C1420]'
                  : isDone
                    ? 'bg-white text-[#17222D] border-[#E3E8E3] hover:border-[#D4DCD6]'
                    : 'bg-[#EEF1EE] text-[#566374] border-[#E3E8E3] opacity-85'
              } ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-[6px] text-[11px] font-mono font-medium ds-num ${
                    isDone
                      ? 'bg-[#E3F3ED] text-[#168B72]'
                      : isCurrent
                        ? 'bg-[#16B8A6] text-[#0C1420]'
                        : 'bg-[#E3E8E3] text-[#566374]'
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
                  className={`font-mono text-[10.5px] uppercase tracking-[0.06em] ${
                    isCurrent ? 'text-[#AEBBC8]' : isDone ? 'text-[#168B72]' : 'text-[#566374]'
                  }`}
                >
                  {isDone ? 'Done' : isCurrent ? 'Next' : 'Locked'}
                </span>
              </div>
              <div className={`text-[13px] font-semibold leading-[1.3] ${isCurrent ? 'text-[#F5F6F2]' : 'text-[#17222D]'}`}>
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
    <div className={`py-4 border-b border-[#E3E8E3] text-left space-y-2 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <p className="text-[15.5px] font-semibold text-[#17222D] leading-[1.45] max-w-[65ch]">
          {whatHappened}
        </p>
        {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
      </div>

      <p className="text-[14.5px] text-[#566374] leading-[1.58] max-w-[65ch]">{whyAndAction}</p>

      {expanded && details && (
        <div className="pt-3 text-[13.5px] text-[#17222D] space-y-2 ds-enter">{details}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {details ? (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0C7A6E] hover:underline cursor-pointer"
          >
            <span>{expanded ? 'Hide' : 'See why'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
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
    </div>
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
  <div className="pt-6 mt-8 border-t border-[#E3E8E3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="text-left">
      <div className="ds-label text-[#566374]">Continue</div>
      {hint && <p className="text-[14px] text-[#566374] mt-0.5">{hint}</p>}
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
  <div className="rounded-[16px] border border-[#E3E8E3] bg-white px-6 py-8 text-left space-y-2 ds-elevation-sm">
    <h3 className="type-card text-[#17222D]">{title}</h3>
    <p className="type-body text-[#566374]">{reason}</p>
    <div className="pt-2">
      <Button variant="primary" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  </div>
);

export const SectionHeader: React.FC<{
  eyebrow?: string;
  title: string;
  description?: string;
  whyItMatters?: string;
  action?: React.ReactNode;
}> = ({ eyebrow, title, description, whyItMatters, action }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
    <div className="space-y-1.5 max-w-2xl text-left">
      {eyebrow && <p className="type-label text-[#0C7A6E]">{eyebrow}</p>}
      <div className="inline-flex items-center gap-2 flex-wrap">
        <h1 className="type-page text-[#17222D]">{title}</h1>
        {whyItMatters && <Tooltip text={whyItMatters} label={`About ${title}`} />}
      </div>
      {description && <p className="type-body text-[#566374]">{description}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
  </div>
);
