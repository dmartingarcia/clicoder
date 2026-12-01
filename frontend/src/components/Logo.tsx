import { useId } from 'react';

export function Logo({ size = 44 }: { size?: number }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden
      focusable="false"
      className="lp-mk"
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0e7490" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${id}-g)`} />
      <rect x="13" y="10" width="38" height="47" rx="6" fill="#f4fbfa" />
      <rect x="22" y="5" width="20" height="11" rx="4" fill="#0b3b44" />
      <rect x="27" y="8" width="10" height="4" rx="2" fill="#f4fbfa" />
      <path
        d="M23 25v8a9 9 0 0 0 18 0v-8"
        fill="none"
        stroke="#0b3b44"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="23" cy="24" r="2.6" fill="#0b3b44" />
      <circle cx="41" cy="24" r="2.6" fill="#0b3b44" />
      <path
        d="M32 42v3.5c0 3.6 2.6 5.5 6 5.5"
        fill="none"
        stroke="#0b3b44"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="40.5" cy="51" r="4.6" fill="#f59e0b" stroke="#0b3b44" strokeWidth="2.4" />
    </svg>
  );
}
