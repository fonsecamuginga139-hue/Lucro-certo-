import * as React from 'react';
import { cn } from '../../lib/utils';

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn('block text-sm font-medium text-[#F1F5F2] leading-snug', className)}
    {...props}
  />
));

Label.displayName = 'Label';
