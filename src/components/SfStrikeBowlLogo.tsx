/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface SfStrikeBowlLogoProps {
  variant?: 'box' | 'dark' | 'light' | 'icon-only';
  theme?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showSubtitle?: boolean;
}

export const SfStrikeBowlLogo: React.FC<SfStrikeBowlLogoProps> = ({
  variant = 'dark',
  theme,
  size = 'md',
  className = '',
  showSubtitle = false
}) => {
  // Height mappings for container
  const heightMap = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-11',
    lg: 'h-12 sm:h-14',
    xl: 'h-16 sm:h-20'
  };

  const imgHeightMap = {
    sm: 'h-7 sm:h-8',
    md: 'h-9 sm:h-10',
    lg: 'h-11 sm:h-12',
    xl: 'h-14 sm:h-16'
  };

  // Determine light mode vs dark mode
  const isLight = theme === 'light' || variant === 'light';
  const isBox = variant === 'box';

  // Logo asset paths based on user requirement:
  // Dark mode: "New SF Bowl Logo_01" with white text
  // Light mode: "New SF Bowl Logo_02"
  const logoSrc = isLight
    ? '/assets/aistudio/New_SF_Bowl_Logo_02_cc5e2aa7.png'
    : '/assets/aistudio/New_SF_Bowl_Logo_01_white_text.png';

  return (
    <div
      className={`inline-flex items-center select-none transition-all ${
        isBox
          ? isLight
            ? 'relative px-3 py-1.5 rounded-2xl bg-white border border-slate-200 shadow-md'
            : 'relative px-3.5 py-1.5 rounded-2xl overflow-hidden shadow-xl border border-blue-500/30 sf-faceted-card'
          : ''
      } ${className}`}
      style={
        isBox && !isLight
          ? {
              background:
                'linear-gradient(135deg, #091536 0%, #0c1c49 45%, #081333 70%, #060e26 100%)'
            }
          : undefined
      }
    >
      {/* Faceted Crystal Polygon overlay for 'box' variant in dark mode */}
      {isBox && !isLight && (
        <div
          className="absolute inset-0 pointer-events-none opacity-40 mix-blend-overlay"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, rgba(0, 168, 232, 0.35) 0%, transparent 60%), linear-gradient(60deg, rgba(30, 64, 175, 0.4) 0%, transparent 50%)'
          }}
        />
      )}

      <div className={`relative flex items-center gap-2.5 ${heightMap[size]}`}>
        {/* Official SF Strike Bowl Logo Image */}
        <img
          src={logoSrc}
          alt="SF Strike Bowl"
          className={`${imgHeightMap[size]} w-auto object-contain shrink-0 drop-shadow-sm select-none pointer-events-none`}
          draggable={false}
        />

        {/* Optional text lockup next to logo icon if needed */}
        {showSubtitle && (
          <div className="flex flex-col justify-center leading-tight pl-1 border-l border-slate-700/40">
            <span
              className={`text-[10px] font-black tracking-widest uppercase ${
                isLight ? 'text-cyan-700' : 'text-cyan-400'
              }`}
            >
              OFFICIAL VENUE
            </span>
            <span
              className={`text-xs font-black tracking-wide ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              PATTAYA
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
