import { useState } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-8 h-8',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`${SIZE_MAP[size]} relative rounded-xl overflow-hidden bg-[#0A0A0B] border border-[var(--border-gold)] flex items-center justify-center shrink-0 ${className}`}
      aria-label="HAMYD AI emblem"
    >
      {!imgFailed ? (
        <img
          src="/src/assets/images/hamyd_hero_emblem_1798054003510.jpg"
          alt="HAMYD AI golden geometric star emblem"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 64 64" className="w-3/4 h-3/4" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect
            x="16"
            y="16"
            width="32"
            height="32"
            stroke="#D4AF37"
            strokeWidth="2.5"
            transform="rotate(0 32 32)"
          />
          <rect
            x="16"
            y="16"
            width="32"
            height="32"
            stroke="#D4AF37"
            strokeWidth="2.5"
            transform="rotate(45 32 32)"
          />
          <circle cx="32" cy="32" r="5" fill="#D4AF37" />
        </svg>
      )}
    </div>
  );
}
