import { useId } from 'react';

/**
 * Brand mark: a progress ring three-quarters complete, a check in the middle and a spark at the
 * ring's leading edge — "one more day done".
 */
export function LogoMark({ size = 34 }: { size?: number }) {
  const gradient = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id={gradient} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="0.55" stopColor="#0d9488" />
          <stop offset="1" stopColor="#115e59" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill={`url(#${gradient})`} />
      <rect x="0.5" y="0.5" width="39" height="39" rx="11.5" fill="none" stroke="#fff" strokeOpacity="0.18" />
      <circle cx="20" cy="20" r="11" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="3.4" />
      <path d="M20 9a11 11 0 1 1-11 11" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M15.2 20.4l3.3 3.3 6.4-6.6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="20" r="2.6" fill="#fcd34d" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo__text">
        Habit<span className="logo__accent">Shaper</span>
      </span>
    </span>
  );
}
