import React from 'react';

export function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'red',
  badge,
  onClick,
  active = false,
}) {
  const accentBorder =
    accent === 'green'
      ? 'border-t-[#25865A]'
      : accent === 'orange'
      ? 'border-t-[#D98A35]'
      : accent === 'gold'
      ? 'border-t-[#C49A53]'
      : accent === 'navy'
      ? 'border-t-[#182235]'
      : 'border-t-[#A91D2B]';

  const iconTint =
    accent === 'green'
      ? 'text-[#25865A] bg-[#25865A]/10'
      : accent === 'orange'
      ? 'text-[#D98A35] bg-[#D98A35]/12'
      : accent === 'gold'
      ? 'text-[#96702E] bg-[#C49A53]/15'
      : accent === 'navy'
      ? 'text-[#182235] bg-[#182235]/10'
      : 'text-[#A91D2B] bg-[#A91D2B]/10';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full nexus-panel rounded-md border-t-2 ${accentBorder} p-3.5 transition-all ${
        onClick ? 'hover:border-[#A91D2B]/50 hover:shadow-md cursor-pointer' : ''
      } ${active ? 'ring-1 ring-[#A91D2B] bg-[#FAF8F3]' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#202329]/60">
          {label}
        </span>
        {Icon && (
          <span className={`p-1.5 rounded ${iconTint}`}>
            <Icon className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="text-xl font-bold text-[#202329] tabular-nums tracking-tight">
          {value}
        </div>
        {badge}
      </div>
      {subtext && (
        <div className="mt-1 text-[11px] text-[#202329]/60 truncate">{subtext}</div>
      )}
    </Tag>
  );
}
