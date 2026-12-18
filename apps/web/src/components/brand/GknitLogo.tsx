import React, { useId } from 'react';

interface GknitLogoProps {
  variant?: 'light' | 'dark';
  showWordmark?: boolean;
  showFullName?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function GknitLogo({
  variant = 'dark',
  showWordmark = true,
  showFullName = false,
  size = 'md',
  className = '',
}: GknitLogoProps) {
  const uid = useId().replace(/:/g, '');
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 38 : 28;
  const textColor = variant === 'dark' ? 'text-white' : 'text-[#1d1d1f]';
  const subTextColor = variant === 'dark' ? 'text-white/65' : 'text-[#6e6e73]';
  const badgeBg = variant === 'dark' ? '#0b0b58' : '#eef3fa';
  const badgeStroke = variant === 'dark' ? 'rgba(38,239,233,0.28)' : 'rgba(0,0,72,0.16)';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={`gknit-arc-${uid}`} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={variant === 'dark' ? '#26EFE9' : '#000048'} />
            <stop offset="55%" stopColor={variant === 'dark' ? '#06C7CC' : '#2F78C4'} />
            <stop offset="100%" stopColor="#26EFE9" />
          </linearGradient>
          <radialGradient id={`gknit-dot-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#5EEAD4" />
            <stop offset="100%" stopColor="#0EA5A4" />
          </radialGradient>
        </defs>

        {/* Soft Apple-style squircle emblem container */}
        <rect
          x="1.5"
          y="1.5"
          width="37"
          height="37"
          rx="11"
          fill={badgeBg}
          stroke={badgeStroke}
          strokeWidth="1.2"
        />

        {/* Smooth, refined sculptural G arc */}
        <path
          d="M27.6 13.4C25.6 11.3 22.95 10 20 10C14.48 10 10 14.48 10 20C10 25.52 14.48 30 20 30C25.1 30 29.32 26.18 29.93 21.25H21.4"
          stroke={`url(#gknit-arc-${uid})`}
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Subtle harmonious interconnected knowledge nodes */}
        <circle cx="27.8" cy="13.2" r="2.2" fill={variant === 'dark' ? '#60B5FF' : '#0071E3'} />
        <circle cx="20.4" cy="21.25" r="2.35" fill={`url(#gknit-dot-${uid})`} />
        <path
          d="M20.4 21.25L27.2 13.9"
          stroke={`url(#gknit-arc-${uid})`}
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-semibold tracking-[0.06em] ${
              size === 'sm' ? 'text-[14px]' : size === 'lg' ? 'text-[20px]' : 'text-[16px]'
            } ${textColor}`}
          >
            GKNIT
          </span>
          {showFullName && (
            <span className={`mt-1 text-[10px] tracking-[0.02em] font-normal ${subTextColor}`}>
              Global Knowledge Network Info Technologies
            </span>
          )}
        </span>
      )}
    </span>
  );
}
