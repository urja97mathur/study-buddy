// Icons copied from the design files (24×24 stroke icons).
import type { CSSProperties } from 'react';

interface P {
  size?: number;
  color?: string;
  width?: number;
  style?: CSSProperties;
}

const base = (size: number, color: string, width: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: width,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const BackIcon = ({ size = 22, color = '#0F2A5C', width = 2.4 }: P) => (
  <svg {...base(size, color, width)}><path d="M15 18l-6-6 6-6" /></svg>
);

export const SpeakerIcon = ({ size = 22, color = '#2F6FE4', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <path d="M11 5 6 9H3v6h3l5 4z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);

export const MicIcon = ({ size = 38, color = '#FFFFFF', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3" />
  </svg>
);

export const TickIcon = ({ size = 20, color = '#FFFFFF', width = 3 }: P) => (
  <svg {...base(size, color, width)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

export const RetryIcon = ({ size = 24, color = '#2F6FE4', width = 2.4 }: P) => (
  <svg {...base(size, color, width)}>
    <path d="M4 12a8 8 0 0 1 14-5.3L20 9" />
    <path d="M20 4v5h-5" />
    <path d="M20 12a8 8 0 0 1-14 5.3L4 15" />
    <path d="M4 20v-5h5" />
  </svg>
);

export const BookmarkIcon = ({ size = 22, color = '#FFFFFF', width = 2.4 }: P) => (
  <svg {...base(size, color, width)}><path d="M6 3h12v18l-6-4-6 4z" /></svg>
);

export const KeyboardIcon = ({ size = 24, color = '#2F6FE4', width = 2 }: P) => (
  <svg {...base(size, color, width)}>
    <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
    <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6.5 14h11" />
  </svg>
);

export const MathsIcon = ({ size = 30, color = '#2F6FE4', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <path d="M4 7h6M7 4v6" />
    <path d="M14 7h6" />
    <path d="M4.5 15.5l5 5M9.5 15.5l-5 5" />
    <path d="M14 16h6M14 20h6" />
  </svg>
);

export const ScienceIcon = ({ size = 30, color = '#2F6FE4', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <path d="M9 3h6" />
    <path d="M10 3v6L4.8 18.6A1.6 1.6 0 0 0 6.2 21h11.6a1.6 1.6 0 0 0 1.4-2.4L14 9V3" />
    <path d="M7.5 15h9" />
  </svg>
);

export const GlobeIcon = ({ size = 30, color = '#2F6FE4', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3a14 14 0 0 1 0 18" />
    <path d="M12 3a14 14 0 0 0 0 18" />
  </svg>
);

export const BulbIcon = ({ size = 40, color = '#2F6FE4', width = 2 }: P) => (
  <svg {...base(size, color, width)}>
    <path d="M9 18h6" />
    <path d="M10 21h4" />
    <path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z" />
  </svg>
);

export const TargetIcon = ({ size = 40, color = '#2F6FE4', width = 2 }: P) => (
  <svg {...base(size, color, width)}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.5" />
  </svg>
);

export const WaveformIcon = ({ size = 28, color = '#2F6FE4', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <path d="M4 10v4" />
    <path d="M8 7v10" />
    <path d="M12 4v16" />
    <path d="M16 8v8" />
    <path d="M20 11v2" />
  </svg>
);

export const PlayIcon = ({ size = 20, color = '#FFFFFF' }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M7 4.5v15l12.5-7.5z" fill={color} />
  </svg>
);

export const LockIcon = ({ size = 22, color = '#4A5F85', width = 2.2 }: P) => (
  <svg {...base(size, color, width)}>
    <rect x="5" y="11" width="14" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
