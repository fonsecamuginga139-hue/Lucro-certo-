import * as React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#28C98A] text-[#0B0F0E] font-semibold hover:bg-[#45D99D] active:scale-[0.98]',
  secondary:
    'bg-[#18221E] text-[#F1F5F2] border border-[#26332D] hover:bg-[#1E2B26] active:scale-[0.98]',
  outline:
    'bg-transparent text-[#F1F5F2] border border-[#26332D] hover:bg-[#18221E] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[#8D9A92] hover:text-[#F1F5F2] hover:bg-[#18221E]',
  danger:
    'bg-[#F06D70]/15 text-[#F06D70] border border-[#F06D70]/40 hover:bg-[#F06D70]/25 active:scale-[0.98]',
};

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[40px] px-3.5 py-2 text-sm rounded-lg',
  md: 'min-h-[44px] px-4 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[48px] px-5 py-3 text-base rounded-xl',
  icon: 'min-h-[44px] min-w-[44px] p-2.5 rounded-xl',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28C98A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F0E] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
