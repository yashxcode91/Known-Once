import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'olive' | 'terracotta' | 'neutral' | 'sand';
}

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium',
        {
          'bg-olive-100 text-olive-800': variant === 'olive',
          'bg-terracotta-50 text-terracotta-600': variant === 'terracotta',
          'bg-row text-ink-700': variant === 'sand',
          'bg-stone-100 text-ink-500': variant === 'neutral',
        },
        className,
      )}
      {...props}
    />
  );
}
