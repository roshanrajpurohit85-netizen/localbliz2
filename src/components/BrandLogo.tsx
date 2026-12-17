import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'monochrome';
  mode?: 'full' | 'compact';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Original LocalBiz AI Geometric Identity:
 * Combines a crisp architectural L-frame, stepped B growth geometry,
 * and an intelligence node—scalable across light, dark, monochrome, and compact surfaces.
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
      ? 'text-white'
      : 'text-[#10131B]';

  const boxSize =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize =
    size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  const bgFill = isMono
    ? 'currentColor'
    : isLightText
      ? '#18243A'
      : '#10131B';
  const strokePrimary = isMono ? 'none' : '#FFFFFF';
  const accentTeal = isMono ? 'currentColor' : '#13B8A6';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        className={`${boxSize} shrink-0`}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {isMono ? (
          <rect
            x="1"
            y="1"
            width="34"
            height="34"
            rx="9"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        ) : (
          <>
            <rect width="36" height="36" rx="9" fill={bgFill} />
            <rect
              x="0.75"
              y="0.75"
              width="34.5"
              height="34.5"
              rx="8.25"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
          </>
        )}
        {/* Architectural L */}
        <path
          d="M10.5 9.5V24.5C10.5 25.6046 11.3954 26.5 12.5 26.5H24.5"
          stroke={isMono ? 'currentColor' : strokePrimary}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Stepped B Growth Geometry */}
        <path
          d="M15.5 21.5V12.5H20.5C22.433 12.5 24 13.8431 24 15.5C24 17.1569 22.433 18.5 20.5 18.5H15.5"
          stroke={accentTeal}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.5 18.5H21.2C23.133 18.5 24.7 19.8431 24.7 21.5C24.7 22.1 24.5 22.7 24.1 23.1"
          stroke={accentTeal}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Intelligence Node */}
        <circle cx="25.8" cy="10.2" r="2.2" fill={accentTeal} />
      </svg>

      {mode === 'full' && (
        <span className={`font-display font-bold tracking-tight ${textSize} ${textColor}`}>
          LocalBiz{' '}
          <span className={isMono ? '' : isLightText ? 'text-[#13B8A6]' : 'text-[#0B7A6F]'}>AI</span>
        </span>
      )}
    </span>
  );
};
