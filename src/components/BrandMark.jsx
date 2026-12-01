import React from 'react';

export function BrandMark({ size = 36, light = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        style={{ width: size, height: size }}
        className="relative flex items-center justify-center rounded-md bg-gradient-to-br from-[#A91D2B] to-[#781724] shadow-sm border border-[#C49A53]/40"
      >
        <svg viewBox="0 0 36 36" className="w-[70%] h-[70%]" fill="none">
          <path
            d="M18 4L30 11V25L18 32L6 25V11L18 4Z"
            stroke="#C49A53"
            strokeWidth="1.6"
          />
          <path
            d="M12.5 23L18 10L23.5 23M14.3 19H21.7"
            stroke="#F7F4ED"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="6.5" r="1.3" fill="#C49A53" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-display font-bold tracking-tight text-base ${
              light ? 'text-[#F7F4ED]' : 'text-[#202329]'
            }`}
          >
            A2B NEXUS
          </span>
          <span className="text-[9px] font-mono font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#C49A53]/20 text-[#C49A53] border border-[#C49A53]/30">
            DEMO
          </span>
        </div>
        <p
          className={`text-[10px] tracking-wider uppercase font-medium ${
            light ? 'text-[#E9E7E1]/70' : 'text-[#202329]/60'
          }`}
        >
          Command &amp; Retail OS
        </p>
      </div>
    </div>
  );
}
