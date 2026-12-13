import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  ClipboardList,
  FolderKanban,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  AttentionListCard,
  CapacityPressureCard,
  KpiGrid,
  ShareBreakdownCard,
  type AttentionRow,
} from '@/components/dashboard/OverviewWidgets';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FormError, LoadingState } from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchAdminReports, fetchAdminServices } from '@/services/admin.service';

const CATEGORY_COLORS = ['#4F6340', '#5F757E', '#C49645', '#B85D52', '#8F9B82', '#A5B29E'];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const reportsQuery = useQuery({
    queryKey: ['admin-reports', days],
    queryFn: () => fetchAdminReports(days),
  });
  const servicesQuery = useQuery({
    queryKey: ['admin-services'],
    queryFn: fetchAdminServices,
  });

  const reports = reportsQuery.data;
  const totals = reports?.totals;
  const activeServices = (servicesQuery.data ?? []).filter((service) => service.isActive);
  const capacityServices = [...activeServices].sort((a, b) => b.capacityPercent - a.capacityPercent);

  const attentionRows: AttentionRow[] = totals
    ? [
        ...(totals.overdueRequests > 0
          ? [
              {
                title: `${totals.overdueRequests} overdue referral(s)`,
                subtitle: 'Open or in review for more than 7 days',
                actionLabel: 'Review',
                onAction: () => navigate('/dashboard/admin/referrals'),
              },
            ]
          : []),
        ...(totals.unassignedRequests > 0
          ? [
              {
                title: `${totals.unassignedRequests} unassigned request(s)`,
                subtitle: 'Open requests without a routed service',
                actionLabel: 'Review',
                onAction: () => navigate('/dashboard/admin/referrals'),
              },
            ]
          : []),
        ...capacityServices
          .filter((service) => service.capacityPercent >= 90)
          .slice(0, 1)
          .map((service) => ({
            title: `${service.name} at ${service.capacityPercent}% capacity`,
            subtitle: 'Review staffing in Service configuration',
            actionLabel: 'Open',
            onAction: () => navigate('/dashboard/admin/configuration'),
          })),
        ...(reports && reports.students.totalStudents > reports.students.profilesCompleted
          ? [
              {
                title: `${
                  reports.students.totalStudents - reports.students.profilesCompleted
                } student profile(s) incomplete`,
                subtitle: 'Missing department, year of study, or student ID',
                actionLabel: 'Review',
                onAction: () => navigate('/dashboard/admin/governance'),
              },
            ]
          : []),
        ...(reports && reports.departments.total === 0
          ? [
              {
                title: 'No university departments configured yet',
                subtitle: 'Create departments to link student profiles and support staff',
                actionLabel: 'Configure',
                onAction: () => navigate('/dashboard/admin/departments'),
              },
            ]
          : []),
        ...(totals.overdueRequests === 0 &&
        totals.unassignedRequests === 0 &&
        capacityServices.every((service) => service.capacityPercent < 90) &&
        !(reports && reports.students.totalStudents > reports.students.profilesCompleted) &&
        !(reports && reports.departments.total === 0)
          ? [
              {
                title: 'All caught up',
                subtitle: 'No overdue or unassigned referrals right now',
                actionLabel: 'Open',
                onAction: () => navigate('/dashboard/admin/referrals'),
              },
            ]
          : []),
      ]
    : [];

  const categorySlices = (reports?.window.byCategory ?? [])
    .filter((item) => item.count > 0)
    .map((item, index) => ({
      label: item.label,
      value: item.count,
      percent: `${item.percent}%`,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }));

  const adminModules = [
    {
      label: 'Departments & capacity',
      caption: reports ? `${reports.departments.active} active of ${reports.departments.total}` : 'Configure teams',
      to: '/dashboard/admin/departments',
      icon: <FolderKanban className="h-4 w-4" />,
    },
    {
      label: 'Referral oversight',
      caption: totals ? `${totals.openRequests + totals.inReviewRequests} open` : 'Review requests',
      to: '/dashboard/admin/referrals',
      icon: <ClipboardList className="h-4 w-4" />,
    },
    {
      label: 'Governance & access',
      caption: reports ? `${reports.students.totalStudents} students` : 'Manage roles',
      to: '/dashboard/admin/governance',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      label: 'Service configuration',
      caption: `${activeServices.length} live services`,
      to: '/dashboard/admin/configuration',
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardLayout
      title="University support overview"
      subtitle={`University-wide · Live data · Last ${days} days`}
      primaryActionLabel="Referral oversight"
      primaryActionTo="/dashboard/admin/referrals"
      secondaryActionLabel="Outcomes & reports"
      secondaryActionTo="/dashboard/admin/outcomes"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Reporting window">
            {([7, 30, 90] as const).map((windowDays) => (
              <button
                key={windowDays}
                type="button"
                onClick={() => setDays(windowDays)}
                aria-pressed={days === windowDays}
                className={
                  days === windowDays
                    ? 'rounded-full bg-olive-600 px-3 py-1 text-xs font-medium text-white transition-colors'
                    : 'rounded-full border border-hairline bg-white px-3 py-1 text-xs font-medium text-ink-700 transition-colors hover:bg-row'
                }
              >
                Last {windowDays} days
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void reportsQuery.refetch();
              void servicesQuery.refetch();
            }}
            disabled={reportsQuery.isFetching || servicesQuery.isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${reportsQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {reportsQuery.isLoading ? (
          <LoadingState label="Loading university support overview…" />
        ) : reportsQuery.isError || !reports ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load the university support overview. Please try again." />
            <Button variant="outline" size="sm" onClick={() => reportsQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <KpiGrid
              stats={[
                {
                  label: 'Active support circles',
                  value: String(totals!.activeSupportCircles),
                  caption: 'Students with open referrals',
                  tone: 'olive',
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  label: 'Overdue referrals',
                  value: String(totals!.overdueRequests),
                  caption: 'Open or in review for 7+ days',
                  tone: totals!.overdueRequests > 0 ? 'terracotta' : 'olive',
                  icon: <AlertTriangle className="h-4 w-4" />,
                },
                {
                  label: 'Unassigned requests',
                  value: String(totals!.unassignedRequests),
                  caption: 'Open without a routed service',
                  tone: 'ink',
                  icon: <UserX className="h-4 w-4" />,
                },
                {
                  label: 'Median resolution',
                  value:
                    totals!.medianResolutionDays !== null ? `${totals!.medianResolutionDays}d` : '—',
                  caption: 'From request to resolved',
                  tone: 'olive',
                  icon: <CalendarClock className="h-4 w-4" />,
                },
              ]}
            />

            <section className="overflow-hidden rounded-xl bg-gradient-to-br from-olive-800 via-olive-700 to-olive-600 text-white shadow-sm">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-100/90">
                    Administration command
                  </p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">
                    {reports.students.totalStudents} registered student(s) · {activeServices.length} live services · {reports.appointments.upcoming} upcoming appointment(s)
                  </h2>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-white text-olive-800 hover:bg-olive-50"
                    onClick={() => navigate('/dashboard/admin/outcomes')}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Outcomes
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    onClick={() => navigate('/dashboard/student')}
                  >
                    Student view
                  </Button>
                </div>
              </div>
              <div className="grid gap-2 border-t border-white/15 p-3 sm:grid-cols-2 xl:grid-cols-4">
                {adminModules.map((mod) => (
                  <Link
                    key={mod.label}
                    to={mod.to}
                    className="group flex items-center gap-3 rounded-lg bg-white/10 px-3.5 py-2.5 transition-colors hover:bg-white/20"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                      {mod.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{mod.label}</span>
                      <span className="block truncate text-[11px] text-olive-100/80">{mod.caption}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              {categorySlices.length > 0 ? (
                <ShareBreakdownCard
                  title="Referral demand · by category"
                  subtitle={`${reports.window.totalRequests} referral(s) in the last ${reports.window.days} days`}
                  slices={categorySlices}
                />
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Referral demand · by category</CardTitle>
                    <CardDescription>No referrals in the last {reports.window.days} days yet</CardDescription>
                  </CardHeader>
                  <CardContent className="py-6 text-center text-xs text-ink-400">
                    Category breakdown will appear here once students submit requests.
                  </CardContent>
                </Card>
              )}

              {servicesQuery.isLoading ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Service capacity pressure</CardTitle>
                  </CardHeader>
                  <CardContent className="py-6">
                    <LoadingState label="Loading service capacity…" />
                  </CardContent>
                </Card>
              ) : servicesQuery.isError ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Service capacity pressure</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 py-5">
                    <FormError message="Unable to load service capacity." />
                    <Button variant="outline" size="sm" onClick={() => servicesQuery.refetch()}>
                      Retry
                    </Button>
                  </CardContent>
                </Card>
              ) : capacityServices.length > 0 ? (
                <CapacityPressureCard
                  title="Service capacity pressure"
                  items={capacityServices.map((service) => ({
                    label: service.name,
                    percent: service.capacityPercent,
                    tone: service.capacityPercent >= 90 ? ('terracotta' as const) : ('olive' as const),
                  }))}
                />
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Service capacity pressure</CardTitle>
                    <CardDescription>No live services configured</CardDescription>
                  </CardHeader>
                  <CardContent className="py-6 text-center text-xs text-ink-400">
                    Add services in Service configuration to track capacity here.
                  </CardContent>
                </Card>
              )}
            </div>

            <AttentionListCard title="Needs attention" rows={attentionRows} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
