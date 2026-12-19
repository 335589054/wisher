import * as React from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

const baseSvgProps = (size: number, className?: string): React.SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
  className,
});

export function WisherSparkleIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" />
    </svg>
  );
}

export function DocIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  );
}

export function CopyIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function CheckIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

export function SendIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

export function PlusSessionIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M21 12v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7" />
      <path d="M16 5h6" />
      <path d="M19 2v6" />
    </svg>
  );
}

export function ChevronIcon({
  size = 14,
  direction = 'down',
  className,
}: IconProps & { direction?: 'down' | 'up' | 'right' }) {
  const rotate =
    direction === 'up' ? 'rotate(180deg)' : direction === 'right' ? 'rotate(-90deg)' : 'none';
  return (
    <svg
      {...baseSvgProps(size, className)}
      style={{ transform: rotate, transition: 'transform 150ms ease' }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function CodeIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M16 18l6-6-6-6" />
      <path d="M8 6l-6 6 6 6" />
    </svg>
  );
}

export function EyeIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function LockIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function EditIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}

export function ExternalLinkIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...baseSvgProps(size, className)}>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <path d="M15 3h6v6" />
      <path d="M10 14L21 3" />
    </svg>
  );
}
