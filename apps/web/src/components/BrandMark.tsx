import { cn } from '@/lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn('flex shrink-0 items-center gap-2.5 whitespace-nowrap', className)}>
      <img
        src="/known-once-logo.svg"
        alt="Known Once"
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 object-contain"
      />
      <span className="text-[18px] font-semibold tracking-tight text-ink-900">Known Once</span>
    </div>
  );
}
