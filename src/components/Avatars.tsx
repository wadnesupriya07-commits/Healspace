import React from 'react';
import type { User } from '../types';

export const AVATAR_OPTIONS: Array<{ id: User['avatar_id']; label: string; bg: string; stroke: string }> = [
  { id: 'lotus', label: 'Lotus', bg: '#EFEAF8', stroke: '#6D5BA3' },
  { id: 'fern', label: 'Fern', bg: '#E8F5F0', stroke: '#2D7A67' },
  { id: 'river', label: 'River', bg: '#E9F3FA', stroke: '#3B82A6' },
  { id: 'mountain', label: 'Peak', bg: '#EEF2F6', stroke: '#4A5D75' },
  { id: 'sun', label: 'Dawn', bg: '#FDF5E6', stroke: '#B57B2E' },
  { id: 'moon', label: 'Moon', bg: '#F2EFF8', stroke: '#5C4D8A' },
];

export const NatureAvatar: React.FC<{ avatarId?: string; size?: number }> = ({
  avatarId = 'lotus',
  size = 36,
}) => {
  const meta = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  return (
    <div
      className="inline-flex items-center justify-center rounded-full shrink-0"
      style={{ width: size, height: size, backgroundColor: meta.bg }}
      aria-label={`${meta.label} avatar`}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke={meta.stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {avatarId === 'fern' && (
          <>
            <path d="M12 20V5" />
            <path d="M12 9c-3 0-5-2-5-4 3 0 5 2 5 4Z" />
            <path d="M12 13c3 0 5-2 5-4-3 0-5 2-5 4Z" />
            <path d="M12 16c-3 0-5-2-5-4 3 0 5 2 5 4Z" />
          </>
        )}
        {avatarId === 'river' && (
          <>
            <path d="M4 9c2.5-2 5.5-2 8 0s5.5 2 8 0" />
            <path d="M4 15c2.5-2 5.5-2 8 0s5.5 2 8 0" />
          </>
        )}
        {avatarId === 'mountain' && (
          <>
            <path d="m3 18 6-10 4 6 3-4 5 8H3Z" />
          </>
        )}
        {avatarId === 'sun' && (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
        {avatarId === 'moon' && <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />}
        {(avatarId === 'lotus' || !['fern', 'river', 'mountain', 'sun', 'moon'].includes(avatarId)) && (
          <>
            <path d="M12 4c2.5 3.5 3 7 0 11-3-4-2.5-7.5 0-11Z" />
            <path d="M12 15c-4-1-7-4-7-8 3.5.5 6 3 7 8Z" />
            <path d="M12 15c4-1 7-4 7-8-3.5.5-6 3-7 8Z" />
            <path d="M5 19h14" />
          </>
        )}
      </svg>
    </div>
  );
};
