import React from 'react';

interface NatureParticlesProps {
  variant?: 'leaves' | 'fireflies' | 'all';
}

export const NatureParticles: React.FC<NatureParticlesProps> = ({ variant = 'all' }) => {
  const leaves = [
    { left: '8%', delay: '0s', duration: '17s', color: '#88C5B0' },
    { left: '24%', delay: '4s', duration: '21s', color: '#B4A7DF' },
    { left: '49%', delay: '7s', duration: '19s', color: '#9BD0BE' },
    { left: '72%', delay: '2s', duration: '23s', color: '#C9BFE8' },
    { left: '89%', delay: '9s', duration: '18s', color: '#8FC7D9' },
  ];

  const fireflies = [
    { left: '14%', top: '28%', delay: '0.5s' },
    { left: '34%', top: '64%', delay: '2.1s' },
    { left: '58%', top: '38%', delay: '1.4s' },
    { left: '77%', top: '52%', delay: '3.2s' },
    { left: '86%', top: '24%', delay: '0.9s' },
    { left: '22%', top: '78%', delay: '2.7s' },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {(variant === 'leaves' || variant === 'all') &&
        leaves.map((leaf, idx) => (
          <svg
            key={`leaf-${idx}`}
            viewBox="0 0 24 24"
            className="animate-float-leaf absolute -top-8 w-4 h-4 opacity-60"
            style={{
              left: leaf.left,
              animationDelay: leaf.delay,
              animationDuration: leaf.duration,
            }}
          >
            <path
              d="M19 3C11 3 5 9 5 17C5 18.7 5.3 20.1 5.9 21C13.7 21 19.8 14.9 19.8 7.1C19.8 5.5 19.5 4.1 19 3Z"
              fill={leaf.color}
              fillOpacity="0.55"
            />
          </svg>
        ))}

      {(variant === 'fireflies' || variant === 'all') &&
        fireflies.map((fly, idx) => (
          <span
            key={`fly-${idx}`}
            className="animate-firefly absolute w-2 h-2 rounded-full bg-[#F7E5A3]"
            style={{
              left: fly.left,
              top: fly.top,
              animationDelay: fly.delay,
              boxShadow: '0 0 12px 3px rgba(247, 229, 163, 0.55)',
            }}
          />
        ))}
    </div>
  );
};

export const BloomingLotusIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={`animate-bloom ${className}`} aria-hidden="true">
    <path
      d="M32 10C37 19 39 27 32 39C25 27 27 19 32 10Z"
      fill="#B8A9E3"
      fillOpacity="0.85"
    />
    <path
      d="M32 39C22 36 14 27 14 17C22 19 29 26 32 39Z"
      fill="#9CCFC0"
      fillOpacity="0.8"
    />
    <path
      d="M32 39C42 36 50 27 50 17C42 19 35 26 32 39Z"
      fill="#9CCFC0"
      fillOpacity="0.8"
    />
    <path
      d="M32 41C21 41 12 36 8 28C16 28 25 32 32 41Z"
      fill="#A5CBE4"
      fillOpacity="0.7"
    />
    <path
      d="M32 41C43 41 52 36 56 28C48 28 39 32 32 41Z"
      fill="#A5CBE4"
      fillOpacity="0.7"
    />
    <ellipse cx="32" cy="46" rx="18" ry="3.5" fill="#77B9A5" fillOpacity="0.45" />
  </svg>
);
