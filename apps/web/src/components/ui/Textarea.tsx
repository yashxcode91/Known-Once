import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="w-full">
        <textarea
          ref={ref}
          className={cn(
            'flex w-full rounded-lg border border-hairline bg-white px-3.5 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-olive-600 focus:outline-none focus:ring-2 focus:ring-olive-600/15 disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
            error && 'border-terracotta-600 focus:border-terracotta-600 focus:ring-terracotta-600/15',
            className,
          )}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs text-terracotta-600">{error}</p>}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
