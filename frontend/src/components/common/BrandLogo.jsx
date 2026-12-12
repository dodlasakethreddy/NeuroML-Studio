import React, { useId } from 'react';

export const BrandLogo = ({ size = 34, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const leftGradId = `nml-left-${uid}`;
  const rightGradId = `nml-right-${uid}`;
  const glowId = `nml-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={leftGradId} x1="8" y1="8" x2="30" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E879F9" />
          <stop offset="55%" stopColor="#C026D3" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
        <linearGradient id={rightGradId} x1="34" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="50%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
        {/* Left Hemisphere: Organic Neural Folds */}
        <path
          d="M29.5 12.5C29.5 9.2 26.2 7.5 22.8 8.6C19.6 9.6 17.5 12.1 16.5 14.8C12.8 15.8 10.2 19.2 10.4 23.2C8.3 25.4 8.2 29.2 10.2 31.8C9.2 35.1 10.5 39.2 13.6 41.2C14.8 44.5 18.2 46.8 22.2 46.5C24.8 48.2 29.5 47.2 29.5 43.2V12.5Z"
          stroke={`url(#${leftGradId})`}
          strokeWidth="3"
        />
        <path d="M23.5 14.5C21.2 16.8 21.8 20.5 24.5 22.2" stroke={`url(#${leftGradId})`} strokeWidth="2.4" />
        <path d="M16.2 21.5C19.2 21.8 21.5 24.2 21.2 27.5" stroke={`url(#${leftGradId})`} strokeWidth="2.4" />
        <path d="M14.2 31.5C17.8 31 20.8 32.8 22.2 36" stroke={`url(#${leftGradId})`} strokeWidth="2.4" />
        <path d="M25.5 29.5C23.5 31.8 23.8 35.8 26.2 38.2" stroke={`url(#${leftGradId})`} strokeWidth="2.4" />
        <path d="M18.2 40.8C20.5 40.5 22.5 41.8 23.5 43.5" stroke={`url(#${leftGradId})`} strokeWidth="2.3" />

        {/* Right Hemisphere + Stem: Circuit Traces */}
        <path
          d="M34.5 12.5C34.5 9.2 37.8 7.5 41.2 8.6C44.4 9.6 46.5 12.1 47.5 14.8C51.2 15.8 53.8 19.2 53.6 23.2C55.7 25.4 55.8 29.2 53.8 31.8C54.8 35.1 53.5 39.2 50.4 41.2C49.2 44.5 45.8 46.8 41.8 46.5C40.4 47.6 38.6 48 37.6 49.8C36.8 51.3 36.2 54.4 35 56.5"
          stroke={`url(#${rightGradId})`}
          strokeWidth="3"
        />
        <path d="M34.5 12.5V43.5C34.5 45.8 33.4 48.2 32 50.5" stroke={`url(#${rightGradId})`} strokeWidth="2.8" />

        <path d="M34.5 18.5H40.5L43 16" stroke={`url(#${rightGradId})`} strokeWidth="2.3" />
        <circle cx="43.8" cy="15.2" r="2.1" fill="#60A5FA" />

        <path d="M34.5 25.5H43.5" stroke={`url(#${rightGradId})`} strokeWidth="2.3" />
        <circle cx="45.2" cy="25.5" r="2.1" fill="#38BDF8" />

        <path d="M34.5 32.5H41.5L45 35.5" stroke={`url(#${rightGradId})`} strokeWidth="2.3" />
        <circle cx="46.2" cy="36.5" r="2.1" fill="#60A5FA" />

        <path d="M34.5 39.5H39.5L41.5 42" stroke={`url(#${rightGradId})`} strokeWidth="2.3" />
        <circle cx="42.4" cy="43" r="2" fill="#38BDF8" />
      </g>
    </svg>
  );
};

export default BrandLogo;
