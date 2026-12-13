import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

export interface KpiStat {
  label: string;
  value: string;
  caption: string;
  tone?: 'olive' | 'terracotta' | 'ink';
  icon?: ReactNode;
}

export function KpiGrid({ stats }: { stats: KpiStat[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <Card
          key={stat.label}
          className="min-w-0 transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(34,37,32,0.08)]"
        >
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-xs font-medium text-ink-500">{stat.label}</p>
              {stat.icon && (
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    stat.tone === 'terracotta'
                      ? 'bg-terracotta-50 text-terracotta-600'
                      : stat.tone === 'ink'
                        ? 'bg-row text-ink-700'
                        : 'bg-olive-100 text-olive-700',
                  )}
                  aria-hidden="true"
                >
                  {stat.icon}
                </span>
              )}
            </div>
            <p
              className={cn(
                'mt-2.5 text-3xl font-semibold tracking-tight tabular-nums',
                stat.tone === 'terracotta'
                  ? 'text-terracotta-600'
                  : stat.tone === 'ink'
                    ? 'text-ink-900'
                    : 'text-olive-600',
              )}
            >
              {stat.value}
            </p>
            <p className="mt-2.5 text-xs text-ink-400">{stat.caption}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export interface ShareSlice {
  label: string;
  value: number;
  percent: string;
  color: string;
}

function buildPieSlices(slices: ShareSlice[]) {
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  let cumulative = 0;

  return slices.map((slice) => {
    const startAngle = (cumulative / total) * 2 * Math.PI - Math.PI / 2;
    cumulative += slice.value;
    const endAngle = (cumulative / total) * 2 * Math.PI - Math.PI / 2;
    const isFullCircle = slice.value > 0 && endAngle - startAngle >= Math.PI * 2 - 0.0001;

    const x1 = 50 + 46 * Math.cos(startAngle);
    const y1 = 50 + 46 * Math.sin(startAngle);
    const x2 = 50 + 46 * Math.cos(endAngle);
    const y2 = 50 + 46 * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

    return {
      ...slice,
      isFullCircle,
      d: `M 50 50 L ${x1} ${y1} A 46 46 0 ${largeArc} 1 ${x2} ${y2} Z`,
    };
  });
}

export function ShareBreakdownCard({
  title,
  subtitle,
  slices,
}: {
  title: string;
  subtitle: string;
  slices: ShareSlice[];
}) {
  const paths = buildPieSlices(slices);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <svg viewBox="0 0 100 100" className="h-40 w-40 shrink-0" aria-hidden="true">
            {paths.map((slice) =>
              slice.isFullCircle ? (
                <circle key={slice.label} cx="50" cy="50" r="46" fill={slice.color} />
              ) : (
                <path key={slice.label} d={slice.d} fill={slice.color} />
              ),
            )}
          </svg>
          <ul className="w-full min-w-0 space-y-2 text-xs">
            {slices.map((slice) => (
              <li key={slice.label} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-ink-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate">{slice.label}</span>
                </div>
                <span className="shrink-0 font-medium tabular-nums text-ink-900">
                  {slice.value} <span className="text-ink-400">· {slice.percent}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

export interface CapacityItem {
  label: string;
  percent: number;
  tone?: 'olive' | 'terracotta';
}

function MiniPieMeter({ percent, color }: { percent: number; color: string }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const angle = (clamped / 100) * 2 * Math.PI - Math.PI / 2;
  const x = 24 + 21 * Math.cos(angle);
  const y = 24 + 21 * Math.sin(angle);
  const largeArc = clamped > 50 ? 1 : 0;

  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#DCE1D6" />
      {clamped === 100 ? (
        <circle cx="24" cy="24" r="21" fill={color} />
      ) : clamped > 0 ? (
        <path d={`M 24 24 L 24 3 A 21 21 0 ${largeArc} 1 ${x} ${y} Z`} fill={color} />
      ) : null}
    </svg>
  );
}

export function CapacityPressureCard({
  title,
  items,
}: {
  title: string;
  items: CapacityItem[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          {items.map((item) => {
            const isHigh = item.tone === 'terracotta' || item.percent >= 90;
            return (
              <div key={item.label} className="flex min-w-0 items-center gap-3.5">
                <MiniPieMeter
                  percent={item.percent}
                  color={isHigh ? '#B85D52' : '#4F6340'}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink-900" title={item.label}>
                    {item.label}
                  </p>
                  <p
                    className={cn(
                      'text-xs font-medium tabular-nums',
                      isHigh ? 'text-terracotta-600' : 'text-ink-500',
                    )}
                  >
                    {item.percent}% used
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export interface AttentionRow {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function AttentionListCard({
  title,
  rows,
}: {
  title: string;
  rows: AttentionRow[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5 pt-1">
        {rows.map((row) => (
          <div
            key={row.title}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-row px-4 py-3 transition-colors hover:bg-olive-50 sm:flex-nowrap"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-900">{row.title}</p>
              <p className="truncate text-xs text-ink-500">{row.subtitle}</p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0" onClick={row.onAction}>
              {row.actionLabel ?? 'Review'}
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
