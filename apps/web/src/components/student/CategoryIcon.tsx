import {
  Accessibility,
  Compass,
  GraduationCap,
  HeartHandshake,
  House,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { SupportRequestCategory } from '@student-wellbeing/shared';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS: Record<SupportRequestCategory, LucideIcon> = {
  MENTAL_WELLBEING: HeartHandshake,
  ACADEMIC: GraduationCap,
  FINANCIAL: Wallet,
  ACCESSIBILITY: Accessibility,
  HOUSING: House,
  OTHER: Compass,
};

export function CategoryIcon({
  category,
  className,
}: {
  category: SupportRequestCategory;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-olive-100 text-olive-700',
        className,
      )}
      aria-hidden="true"
    >
      <Icon className="h-4.5 w-4.5" />
    </span>
  );
}
