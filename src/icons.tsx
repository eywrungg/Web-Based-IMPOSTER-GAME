import type { SVGProps } from 'react';

export type IconName =
  | 'animals'
  | 'arrow-left'
  | 'arrow-right'
  | 'bolt'
  | 'bot'
  | 'chart'
  | 'check'
  | 'countries'
  | 'crown'
  | 'eye-off'
  | 'food'
  | 'globe'
  | 'info'
  | 'layers'
  | 'lock'
  | 'mask'
  | 'movies'
  | 'pause'
  | 'play'
  | 'refresh'
  | 'shield'
  | 'shuffle'
  | 'skull'
  | 'spark'
  | 'sports'
  | 'target'
  | 'technology'
  | 'timer'
  | 'users'
  | 'vote'
  | 'warning'
  | 'x';

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
};

const commonProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  strokeWidth: 1.8,
  viewBox: '0 0 24 24',
};

function iconPaths(name: IconName) {
  switch (name) {
    case 'animals':
      return (
        <>
          <path d="M7.5 13.5c-1.38 0-2.5 1.12-2.5 2.5S6.12 18.5 7.5 18.5c.65 0 1.24-.25 1.68-.65.76-.7 1.64-.7 2.4 0 .44.4 1.03.65 1.68.65 1.38 0 2.5-1.12 2.5-2.5s-1.12-2.5-2.5-2.5c-.64 0-1.24.24-1.7.67a2.42 2.42 0 0 1-3.12 0 2.47 2.47 0 0 0-1.94-.67Z" />
          <circle cx="6.5" cy="9" r="1.75" />
          <circle cx="10" cy="6.75" r="1.75" />
          <circle cx="14" cy="6.75" r="1.75" />
          <circle cx="17.5" cy="9" r="1.75" />
        </>
      );
    case 'arrow-left':
      return (
        <>
          <path d="M19 12H5" />
          <path d="m11 18-6-6 6-6" />
        </>
      );
    case 'arrow-right':
      return (
        <>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </>
      );
    case 'bolt':
      return <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />;
    case 'bot':
      return (
        <>
          <path d="M9 4h6" />
          <path d="M12 4V2" />
          <rect x="4" y="7" width="16" height="11" rx="4" />
          <path d="M8 22v-4M16 22v-4" />
          <circle cx="9" cy="12" r="1" />
          <circle cx="15" cy="12" r="1" />
          <path d="M9 15c.9.67 1.97 1 3 1s2.1-.33 3-1" />
        </>
      );
    case 'chart':
      return (
        <>
          <path d="M4 20h16" />
          <path d="M7 20v-6" />
          <path d="M12 20V8" />
          <path d="M17 20v-10" />
        </>
      );
    case 'check':
      return <path d="m5 12 4.2 4.2L19 6.5" />;
    case 'countries':
      return (
        <>
          <path d="M6 21V5" />
          <path d="M6 6c2-1.5 4-.5 6 0s4 1.5 6 0v9c-2 1.5-4 .5-6 0s-4-1.5-6 0" />
        </>
      );
    case 'crown':
      return (
        <>
          <path d="m3 8 4.2 4.1L12 5l4.8 7.1L21 8l-2 11H5L3 8Z" />
          <path d="M7 19h10" />
        </>
      );
    case 'eye-off':
      return (
        <>
          <path d="M3 3 21 21" />
          <path d="M10.7 6.1A10.96 10.96 0 0 1 12 6c5.5 0 9.5 6 9.5 6a18.6 18.6 0 0 1-3.47 3.92" />
          <path d="M6.2 6.8A18.7 18.7 0 0 0 2.5 12s4 6 9.5 6c1.3 0 2.54-.24 3.67-.68" />
          <path d="M9.9 9.9A3 3 0 0 0 14.1 14.1" />
        </>
      );
    case 'food':
      return (
        <>
          <path d="M4.5 2v8" />
          <path d="M7.5 2v8" />
          <path d="M6 10v12" />
          <path d="M14 2v7c0 1.66 1.34 3 3 3h.5V22" />
          <path d="M17 2v8" />
        </>
      );
    case 'globe':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3c2.6 2.2 4 5.5 4 9s-1.4 6.8-4 9c-2.6-2.2-4-5.5-4-9s1.4-6.8 4-9Z" />
        </>
      );
    case 'info':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r=".6" fill="currentColor" stroke="none" />
        </>
      );
    case 'layers':
      return (
        <>
          <path d="m12 3 8 4.5-8 4.5L4 7.5 12 3Z" />
          <path d="m4 11.5 8 4.5 8-4.5" />
          <path d="m4 15.5 8 4.5 8-4.5" />
        </>
      );
    case 'lock':
      return (
        <>
          <rect x="5" y="10" width="14" height="11" rx="3" />
          <path d="M8 10V7a4 4 0 1 1 8 0v3" />
        </>
      );
    case 'mask':
      return (
        <>
          <path d="M4 11c0-2.2 1.6-4 3.8-4.4L12 6l4.2.6A4.5 4.5 0 0 1 20 11c0 3.9-3.6 7-8 7s-8-3.1-8-7Z" />
          <path d="M8.5 11.5c.7-.7 1.5-1 2.5-1s1.8.3 2.5 1" />
          <path d="M6.8 11.2h.01M17.2 11.2h.01" />
        </>
      );
    case 'movies':
      return (
        <>
          <rect x="4" y="5" width="16" height="14" rx="2.5" />
          <path d="M8 5v14M16 5v14M4 9h16M4 15h16" />
        </>
      );
    case 'pause':
      return (
        <>
          <rect x="6.5" y="5" width="4" height="14" rx="1" />
          <rect x="13.5" y="5" width="4" height="14" rx="1" />
        </>
      );
    case 'play':
      return <path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none" />;
    case 'refresh':
      return (
        <>
          <path d="M20 5v5h-5" />
          <path d="M4 19v-5h5" />
          <path d="M18 10a7 7 0 0 0-12-3l-1 1" />
          <path d="M6 14a7 7 0 0 0 12 3l1-1" />
        </>
      );
    case 'shield':
      return (
        <>
          <path d="M12 3 5.5 5.6v5.6c0 4.3 2.7 8.2 6.5 9.8 3.8-1.6 6.5-5.5 6.5-9.8V5.6L12 3Z" />
          <path d="m9.5 12 1.7 1.7 3.3-3.7" />
        </>
      );
    case 'shuffle':
      return (
        <>
          <path d="M17 3h4v4" />
          <path d="m3 7 4.5 0c1.3 0 2.54.6 3.34 1.63L17 16" />
          <path d="m17 21 4-4h-4" />
          <path d="m3 17 4.5 0c1.3 0 2.54-.6 3.34-1.63L14 11" />
        </>
      );
    case 'skull':
      return (
        <>
          <path d="M12 3a7 7 0 0 0-7 7c0 2.7 1.53 5.03 3.76 6.2V19a1 1 0 0 0 1 1h4.48a1 1 0 0 0 1-1v-2.8A6.98 6.98 0 0 0 19 10a7 7 0 0 0-7-7Z" />
          <circle cx="9.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
          <path d="M10 14h4" />
        </>
      );
    case 'spark':
      return (
        <>
          <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
          <path d="m5 3 .6 1.9L7.5 5.5 5.6 6.1 5 8 4.4 6.1 2.5 5.5l1.9-.6L5 3Z" />
          <path d="m19 16 .7 2.2 2.3.8-2.3.7-.7 2.3-.8-2.3-2.2-.7 2.2-.8.8-2.2Z" />
        </>
      );
    case 'sports':
      return (
        <>
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="M7 5h10v3a5 5 0 0 1-10 0V5Z" />
          <path d="M7 7H5a2 2 0 0 0 0 4h2" />
          <path d="M17 7h2a2 2 0 1 1 0 4h-2" />
        </>
      );
    case 'target':
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </>
      );
    case 'technology':
      return (
        <>
          <rect x="7" y="7" width="10" height="10" rx="2" />
          <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
        </>
      );
    case 'timer':
      return (
        <>
          <circle cx="12" cy="13" r="8" />
          <path d="M12 13V9.5" />
          <path d="m12 13 3 2" />
          <path d="M9 2h6" />
          <path d="M12 2v3" />
        </>
      );
    case 'users':
      return (
        <>
          <circle cx="9" cy="9" r="3" />
          <circle cx="17" cy="10" r="2.5" />
          <path d="M4 19a5 5 0 0 1 10 0" />
          <path d="M14.5 18a4 4 0 0 1 5.5-3.7" />
        </>
      );
    case 'vote':
      return (
        <>
          <path d="M7 10.5 12 6l5 4.5" />
          <path d="M6 10v9h12v-9" />
          <path d="m9.5 14 1.5 1.5 3.5-3.5" />
        </>
      );
    case 'warning':
      return (
        <>
          <path d="m12 3 9 16H3L12 3Z" />
          <path d="M12 9v4.5" />
          <circle cx="12" cy="17" r=".65" fill="currentColor" stroke="none" />
        </>
      );
    case 'x':
      return (
        <>
          <path d="M6 6 18 18" />
          <path d="M18 6 6 18" />
        </>
      );
  }
}

export function Icon({ name, className, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className ?? 'h-5 w-5'}
      {...commonProps}
      {...props}
    >
      {iconPaths(name)}
    </svg>
  );
}
