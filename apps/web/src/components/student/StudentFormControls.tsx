import { forwardRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const selectClassName =
  'flex h-10 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-sm text-ink-900 focus:border-olive-600 focus:outline-none focus:ring-2 focus:ring-olive-600/15 disabled:cursor-not-allowed disabled:opacity-50 transition-colors';

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-ink-700">
      {children}
    </label>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, wrapperClassName, error, children, ...props }, ref) => {
    return (
      <div className={cn('w-full min-w-0', wrapperClassName)}>
        <select
          ref={ref}
          className={cn(selectClassName, 'min-w-0', error && 'border-terracotta-600', className)}
          {...props}
        >
          {children}
        </select>
        {error && <p className="mt-1.5 text-xs text-terracotta-600">{error}</p>}
      </div>
    );
  },
);

Select.displayName = 'Select';

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-lg border border-terracotta-500/30 bg-terracotta-50 px-3.5 py-2.5 text-xs font-medium text-terracotta-600">
      {message}
    </div>
  );
}

export function FormSuccess({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-lg border border-olive-200 bg-olive-50 px-3.5 py-2.5 text-xs font-medium text-olive-800">
      {message}
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-hairline bg-white px-5 py-8">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-olive-200 border-t-olive-600" />
      <p className="text-sm text-ink-500">{label}</p>
    </div>
  );
}

export function formatAppointmentDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AppointmentDateBlock({ iso }: { iso: string }) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <div
      className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-white py-1.5 shadow-xs ring-1 ring-hairline"
      aria-hidden="true"
    >
      <span className="text-base font-semibold leading-none text-olive-700 tabular-nums">
        {date.getDate()}
      </span>
      <span className="mt-1 text-[10px] font-semibold tracking-wider text-ink-400">
        {date.toLocaleString(undefined, { month: 'short' }).toUpperCase()}
      </span>
    </div>
  );
}

export function formatRequestDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
