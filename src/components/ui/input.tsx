import * as React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          'flex min-h-[46px] w-full rounded-xl border border-[#26332D] bg-[#121A17] px-3.5 py-2.5 text-base text-[#F1F5F2] placeholder:text-[#8D9A92]/70 transition-colors focus-visible:outline-none focus-visible:border-[#28C98A] focus-visible:ring-2 focus-visible:ring-[#28C98A]/30 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
