import { cn } from '@/lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="16" cy="16" r="15" stroke="#4F6340" strokeWidth="1.5" fill="#F2F5EF" />
        <circle cx="16" cy="11.5" r="2.75" fill="#4F6340" />
        <path
          d="M11 21.5C11 18.7386 13.2386 16.5 16 16.5C18.7614 16.5 21 18.7386 21 21.5"
          stroke="#4F6340"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="9" cy="13.5" r="1.5" fill="#687D56" />
        <circle cx="23" cy="13.5" r="1.5" fill="#687D56" />
      </svg>
      <span className="text-base font-semibold tracking-tight text-ink-900">WellbeingHub</span>
    </div>
  );
}
