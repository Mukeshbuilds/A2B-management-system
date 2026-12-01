import React from 'react';

const TONE_CLASSES = {
  green: 'bg-[#25865A]/12 text-[#1E6B47] border-[#25865A]/30',
  orange: 'bg-[#D98A35]/14 text-[#A36016] border-[#D98A35]/35',
  red: 'bg-[#A91D2B]/12 text-[#8C1521] border-[#A91D2B]/30',
  gold: 'bg-[#C49A53]/18 text-[#856224] border-[#C49A53]/40',
  navy: 'bg-[#182235]/10 text-[#182235] border-[#182235]/25',
  neutral: 'bg-[#E9E7E1] text-[#202329]/80 border-[#D5D1C7]',
};

export function StatusBadge({ tone = 'neutral', dot = false, children, className = '' }) {
  const cls = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  const dotColor =
    tone === 'green'
      ? 'bg-[#25865A]'
      : tone === 'orange'
      ? 'bg-[#D98A35]'
      : tone === 'red'
      ? 'bg-[#A91D2B]'
      : 'bg-[#C49A53]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold rounded border ${cls} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />}
      {children}
    </span>
  );
}

export function HealthBadge({ health }) {
  if (health === 'critical') {
    return (
      <StatusBadge tone="red" dot>
        Critical Alert
      </StatusBadge>
    );
  }
  if (health === 'attention') {
    return (
      <StatusBadge tone="orange" dot>
        Attention
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="green" dot>
      Normal Ops
    </StatusBadge>
  );
}
