import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-olive-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
        {
          'bg-olive-600 text-white hover:bg-olive-700 shadow-xs': variant === 'primary',
          'bg-olive-100 text-olive-800 hover:bg-olive-200': variant === 'secondary',
          'border border-hairline bg-white text-ink-900 hover:bg-row shadow-2xs':
            variant === 'outline',
          'text-ink-500 hover:bg-row hover:text-ink-900': variant === 'ghost',
          'bg-terracotta-600 text-white hover:bg-terracotta-500 shadow-xs': variant === 'danger',
        },
        {
          'min-h-8 px-3 py-1.5 text-xs': size === 'sm',
          'min-h-9.5 px-4 py-2 text-sm': size === 'md',
          'min-h-11 px-5 py-2.5 text-sm': size === 'lg',
        },
        className,
      )}
      {...props}
    />
  );
}
