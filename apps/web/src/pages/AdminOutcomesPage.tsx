import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download } from 'lucide-react';
import type { ReportBreakdownItem } from '@student-wellbeing/shared';
import { KpiGrid } from '@/components/dashboard/OverviewWidgets';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  FormError,
  LoadingState,
  Select,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { cn } from '@/lib/utils';
import { fetchAdminReports } from '@/services/admin.service';

function BreakdownBars({ title, items }: { title: string; items: ReportBreakdownItem[] }) {
  const max = Math.max(0, ...items.map((item) => item.count));
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5 pt-1">
        {items.length === 0 || items.every((item) => item.count === 0) ? (
          <p className="py-4 text-center text-xs text-ink-400">No data in this period yet.</p>
        ) : (
          items.map((item) => (
            <div key={item.key} className="text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-ink-700">{item.label}</span>
                <span className="shrink-0 font-medium tabular-nums text-ink-900">
                  {item.count} <span className="font-normal text-ink-400">· {item.percent}%</span>
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-row">
                <div
                  className="h-full rounded-full bg-olive-500 transition-all"
                  style={{ width: `${max > 0 ? Math.max(2, (item.count / max) * 100) : 0}%` }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function AdminOutcomesPage() {
  const [days, setDays] = useState(30);

  const reportsQuery = useQuery({
    queryKey: ['admin-reports', days],
    queryFn: () => fetchAdminReports(days),
  });

  const reports = reportsQuery.data;
  const trendMax = useMemo(
    () => Math.max(1, ...(reports?.window.trend.map((point) => point.count) ?? [1])),
    [reports],
  );

  const exportCsv = () => {
    if (!reports) return;
    const rows: string[] = ['section,key,label,count,percent'];
    for (const item of [...reports.window.byCategory]) {
      rows.push(['by_category', item.key, `"${item.label}"`, String(item.count), String(item.percent)].join(','));
    }
    for (const item of reports.window.byStatus) {
      rows.push(['by_status', item.key, `"${item.label}"`, String(item.count), String(item.percent)].join(','));
    }
    for (const item of reports.appointments.byService) {
      rows.push(['appointments_by_service', item.key, `"${item.label}"`, String(item.count), String(item.percent)].join(','));
    }
    rows.push(['summary', 'total_requests', '"Total referrals (all time)"', String(reports.totals.totalRequests), ''].join(','));
    rows.push(['summary', 'resolved', '"Resolved referrals"', String(reports.totals.resolvedRequests), String(reports.totals.resolutionRatePercent)].join(','));
    rows.push(['summary', 'overdue', '"Overdue referrals"', String(reports.totals.overdueRequests), ''].join(','));

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `outcomes-report-${days}d.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      title="Outcomes & reports"
      subtitle="Live institutional outcomes computed from platform activity"
      primaryActionLabel="Referral oversight"
      primaryActionTo="/dashboard/admin/referrals"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/admin"
    >
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-500">
            All figures are computed live from stored requests, appointments, and profiles.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              wrapperClassName="w-full sm:w-44"
              aria-label="Report period"
              value={String(days)}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </Select>
            <Button variant="outline" size="sm" className="shrink-0" disabled={!reports} onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        {reportsQuery.isLoading ? (
          <LoadingState label="Computing outcomes report…" />
        ) : reportsQuery.isError || !reports ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load the outcomes report. Please try again." />
            <Button variant="outline" size="sm" onClick={() => reportsQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <KpiGrid
              stats={[
                {
                  label: `Referrals (last ${reports.window.days} days)`,
                  value: String(reports.window.totalRequests),
                  caption: `${reports.totals.totalRequests} all time`,
                  tone: 'olive',
                  icon: <BarChart3 className="h-4 w-4" />,
                },
                {
                  label: 'Resolution rate',
                  value: `${reports.totals.resolutionRatePercent}%`,
                  caption: `${reports.totals.resolvedRequests} resolved all time`,
                  tone: 'olive',
                },
                {
                  label: 'Median resolution time',
                  value:
                    reports.totals.medianResolutionDays !== null
                      ? `${reports.totals.medianResolutionDays}d`
                      : '—',
                  caption: 'Request created to resolved',
                  tone: 'ink',
                },
                {
                  label: 'Upcoming appointments',
                  value: String(reports.appointments.upcoming),
                  caption: `${reports.appointments.total} booked all time`,
                  tone: 'olive',
                },
              ]}
            />

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>Referral volume</CardTitle>
                    <CardDescription>
                      Requests created per day · last {reports.window.trend.length} days
                    </CardDescription>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-ink-500">
                    Peak {trendMax}/day
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                {reports.window.totalRequests === 0 &&
                reports.window.trend.every((point) => point.count === 0) ? (
                  <p className="py-6 text-center text-xs text-ink-400">
                    No referrals in this period yet — volume will appear here as students submit requests.
                  </p>
                ) : (
                  <>
                    <div className="flex h-32 items-end gap-0.5 sm:gap-1" aria-hidden="true">
                      {reports.window.trend.map((point) => (
                        <div
                          key={point.date}
                          className={cn(
                            'min-w-0.5 flex-1 rounded-t-sm transition-all',
                            point.count > 0 ? 'bg-olive-500' : 'bg-olive-100',
                          )}
                          style={{ height: `${point.count > 0 ? Math.max(8, (point.count / trendMax) * 100) : 3}%` }}
                          title={`${point.date}: ${point.count} referral(s)`}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-[10px] text-ink-400">
                      <span>{reports.window.trend[0]?.label}</span>
                      <span>{reports.window.trend[reports.window.trend.length - 1]?.label}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <BreakdownBars title="Referrals by category" items={reports.window.byCategory} />
              <BreakdownBars title="Referrals by status" items={reports.window.byStatus} />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <BreakdownBars title="Appointments by service" items={reports.appointments.byService} />
              <Card>
                <CardHeader>
                  <CardTitle>Appointments</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-1 text-xs">
                  {[
                    { label: 'Scheduled', value: reports.appointments.scheduled },
                    { label: 'Upcoming', value: reports.appointments.upcoming },
                    { label: 'Completed', value: reports.appointments.completed },
                    { label: 'Cancelled', value: reports.appointments.cancelled },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between border-b border-hairline py-1.5 last:border-b-0"
                    >
                      <span className="text-ink-500">{row.label}</span>
                      <span className="font-medium tabular-nums text-ink-900">{row.value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Community & coverage</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-1 text-xs">
                  {[
                    { label: 'Registered students', value: String(reports.students.totalStudents) },
                    {
                      label: 'Profiles completed',
                      value: `${reports.students.profilesCompleted} (${reports.students.profileCompletionRatePercent}%)`,
                    },
                    {
                      label: 'Active departments',
                      value: `${reports.departments.active} of ${reports.departments.total}`,
                    },
                    {
                      label: 'Active services',
                      value: `${reports.services.active} of ${reports.services.total}`,
                    },
                    { label: 'Overdue referrals', value: String(reports.totals.overdueRequests) },
                    { label: 'Unassigned requests', value: String(reports.totals.unassignedRequests) },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between border-b border-hairline py-1.5 last:border-b-0"
                    >
                      <span className="text-ink-500">{row.label}</span>
                      <span className="font-medium tabular-nums text-ink-900">{row.value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
