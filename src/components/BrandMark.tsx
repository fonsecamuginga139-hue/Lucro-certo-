import { cn } from '../lib/utils';

interface BrandMarkProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function BrandMark({ className, size = 'md' }: BrandMarkProps) {
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-xl bg-[#121A17] border border-[#26332D] shrink-0',
        dim,
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none">
        <path
          d="M9 24.5V11.5C9 10.67 9.67 10 10.5 10H13.5C14.33 10 15 10.67 15 11.5V21.5H24.5C25.33 21.5 26 22.17 26 23V24.5C26 25.33 25.33 26 24.5 26H10.5C9.67 26 9 25.33 9 24.5Z"
          fill="#28C98A"
        />
        <path
          d="M19 16.5L22.2 19.3L27 12.5"
          stroke="#45D99D"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
