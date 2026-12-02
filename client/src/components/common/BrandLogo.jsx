import React from 'react';
import aceLogo from '../../assets/ace-logo.png';

const SIZE_CLASSES = {
  xs: { box: 'w-4 h-4 rounded-[4px] p-[1.5px]', img: 'w-full h-full' },
  sm: { box: 'w-8 h-8 rounded-lg p-1', img: 'w-full h-full' },
  md: { box: 'w-9 h-9 rounded-xl p-1', img: 'w-full h-full' },
  lg: { box: 'w-11 h-11 rounded-xl p-1.5', img: 'w-full h-full' },
  xl: { box: 'w-14 h-14 rounded-2xl p-2', img: 'w-full h-full' },
};

/**
 * Reusable ACE Brand Mark supporting:
 * - "badge" (default framed "a" monogram)
 * - "bare" (unframed "a" monogram)
 * - "lockup" (stacked full logo: sculpted "a" mark above "ACE | Academic & Career Engine")
 * - "horizontal" (compact header lockup: "a" + "ACE | Academic & Career Engine")
 */
export default function BrandLogo({
  size = 'md',
  variant = 'badge',
  theme = 'light',
  className = '',
}) {
  const s = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const isDarkSurface = theme === 'dark';

  if (variant === 'lockup') {
    const titleColor = isDarkSurface ? 'text-[#F7F4EE]' : 'text-[#2B2B2B]';
    const subColor = isDarkSurface ? 'text-[#D4CCC1]' : 'text-[#3A3530]';
    const barColor = isDarkSurface ? 'bg-[#D8B692]' : 'bg-[#1C1814]';
    const markSize =
      size === 'xl'
        ? 'w-20 h-20 p-2 rounded-2xl'
        : size === 'lg'
        ? 'w-14 h-14 p-1.5 rounded-2xl'
        : 'w-11 h-11 p-1.5 rounded-xl';
    const aceTextSize =
      size === 'xl' ? 'text-3xl' : size === 'lg' ? 'text-2xl' : 'text-xl';
    const subTextSize =
      size === 'xl' ? 'text-xs' : size === 'lg' ? 'text-[11px]' : 'text-[10px]';

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <div
          className={`${markSize} bg-[#F5F2EC] border border-[#D8B692]/60 flex items-center justify-center shadow-[0_6px_18px_rgba(20,16,13,0.18)] mb-2`}
        >
          <img
            src={aceLogo}
            alt="ACE Academic & Career Engine Logo"
            draggable={false}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`font-sans font-extrabold ${aceTextSize} tracking-tight leading-none ${titleColor}`}
          >
            ACE
          </span>
          <span className={`w-[2px] self-stretch ${barColor} rounded-full`} />
          <div
            className={`font-sans font-semibold ${subTextSize} leading-[1.2] text-left ${subColor}`}
          >
            <span className="block">Academic &amp;</span>
            <span className="block">Career Engine</span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'horizontal') {
    const titleColor = isDarkSurface ? 'text-[#F7F4EE]' : 'text-[#1C1814]';
    const subColor = isDarkSurface ? 'text-[#D4CCC1]' : 'text-[#5C564F]';
    const barColor = isDarkSurface ? 'bg-[#D8B692]/75' : 'bg-[#1C1814]/70';

    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <div
          className={`${s.box} bg-[#F5F2EC] border border-[#D8B692]/60 flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden`}
        >
          <img
            src={aceLogo}
            alt="ACE Logo"
            draggable={false}
            className={`${s.img} object-contain`}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className={`font-sans font-extrabold text-lg tracking-tight leading-none ${titleColor}`}>
            ACE
          </span>
          <span className={`w-[1.5px] h-6 ${barColor} rounded-full`} />
          <div className={`text-[9.5px] font-semibold leading-[1.15] ${subColor}`}>
            <span className="block">Academic &amp;</span>
            <span className="block">Career Engine</span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'bare') {
    return (
      <img
        src={aceLogo}
        alt="ACE Logo"
        draggable={false}
        className={`${s.box} object-contain select-none ${className}`}
      />
    );
  }

  return (
    <div
      className={`${s.box} bg-[#FAF5EB] border border-[#D8B692]/60 flex items-center justify-center flex-shrink-0 shadow-[0_4px_14px_rgba(20,16,13,0.18)] overflow-hidden select-none ${className}`}
    >
      <img
        src={aceLogo}
        alt="ACE Logo"
        draggable={false}
        className={`${s.img} object-contain`}
      />
    </div>
  );
}
