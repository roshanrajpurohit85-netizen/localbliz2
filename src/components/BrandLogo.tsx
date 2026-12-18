import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'monochrome';
  mode?: 'full' | 'compact';
  size?: 'sm' | 'md' | 'lg' | 'nav' | 'sidebar';
}

/**
 * LocalBiz AI Identity (DESIGN.md / Stitch):
 * Three ascending vertical metric bars paired with an Instrument Serif wordmark.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  mode = 'full',
  size = 'md',
}) => {
  const isMono = variant === 'monochrome';
  const isLightText = variant === 'light';

  const textColor = isMono
    ? 'text-current'
    : isLightText
      ? 'text-[#F5F6F2]'
      : 'text-[#0C1420]';

  const boxSize =
    size === 'sm'
      ? 'w-7 h-7'
      : size === 'nav' || size === 'lg'
        ? 'w-8 h-8'
        : size === 'sidebar'
          ? 'w-8 h-8'
          : 'w-8 h-8';

  const textSize =
    size === 'sm'
      ? 'text-[18px]'
      : size === 'nav' || size === 'lg'
        ? 'text-[23px]'
        : size === 'sidebar'
          ? 'text-[22px]'
          : 'text-[20px]';

  const bgFill = isMono ? 'none' : isLightText ? '#111C2B' : '#0C1420';
  const borderStroke = isMono ? 'currentColor' : isLightText ? '#26313D' : '#182538';
  const barLow = isMono ? 'currentColor' : '#4E657A';
  const barMid = isMono ? 'currentColor' : '#0E8A7D';
  const barHigh = isMono ? 'currentColor' : '#16B8A6';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        className={`${boxSize} shrink-0`}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7.25" fill={bgFill} stroke={borderStroke} strokeWidth="1.25" />
        <rect x="8.5" y="16" width="3" height="8" rx="1.2" fill={barLow} />
        <rect x="14.5" y="12" width="3" height="12" rx="1.2" fill={barMid} />
        <rect x="20.5" y="8" width="3" height="16" rx="1.2" fill={barHigh} />
      </svg>

      {mode === 'full' && (
        <span
          className={`font-serif font-normal tracking-[-0.015em] leading-none ${textSize} ${textColor}`}
        >
          LocalBiz AI
        </span>
      )}
    </span>
  );
};
