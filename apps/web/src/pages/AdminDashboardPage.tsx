import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarClock, ShieldCheck, UserX, Users } from 'lucide-react';
import {
  AttentionListCard,
  CapacityPressureCard,
  KpiGrid,
  ShareBreakdownCard,
  type AttentionRow,
} from '@/components/dashboard/OverviewWidgets';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FormError, LoadingState } from '@/components/student/StudentFormControls';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchAdminReports, fetchAdminServices } from '@/services/admin.service';

const CATEGORY_COLORS = ['#4F6340', '#5F757E', '#C49645', '#B85D52', '#8F9B82', '#A5B29E'];

export function AdminDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const reportsQuery = useQuery({
    queryKey: ['admin-reports', 30],
    queryFn: () => fetchAdminReports(30),
  });
  const servicesQuery = useQuery({
    queryKey: ['admin-services'],
    queryFn: fetchAdminServices,
  });

  const reports = reportsQuery.data;
  const totals = reports?.totals;
  const activeServices = (servicesQuery.data ?? []).filter((service) => service.isActive);
  const topCapacityServices = [...activeServices]
    .sort((a, b) => b.capacityPercent - a.capacityPercent)
    .slice(0, 4);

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
        ...topCapacityServices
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
        ...(totals.overdueRequests === 0 &&
        totals.unassignedRequests === 0 &&
        topCapacityServices.every((service) => service.capacityPercent < 90) &&
        !(reports && reports.students.totalStudents > reports.students.profilesCompleted)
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

  return (
    <DashboardLayout
      title="University support overview"
      subtitle="University-wide · Live data from platform activity"
      primaryActionLabel="Referral oversight"
      primaryActionTo="/dashboard/admin/referrals"
      secondaryActionLabel="Outcomes & reports"
      secondaryActionTo="/dashboard/admin/outcomes"
    >
      <div className="space-y-5">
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

            <div className="grid gap-5 lg:grid-cols-2">
              {categorySlices.length > 0 ? (
                <ShareBreakdownCard
                  title="Referral demand · by category"
                  subtitle={`${reports.window.totalRequests} referrals in the last ${reports.window.days} days`}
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
              ) : topCapacityServices.length > 0 ? (
                <CapacityPressureCard
                  title="Service capacity pressure"
                  items={topCapacityServices.map((service) => ({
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

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <AttentionListCard title="Needs attention" rows={attentionRows} />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Authenticated administrator</CardTitle>
                  <CardDescription>Verified server-side RBAC session</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-hairline py-1.5">
                    <span className="text-ink-500">Name</span>
                    <span className="font-medium text-ink-900">{user?.fullName}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-hairline py-1.5">
                    <span className="text-ink-500">Email</span>
                    <span className="font-medium text-ink-900">{user?.email}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-hairline py-1.5">
                    <span className="text-ink-500">Role policy</span>
                    <Badge variant="olive">
                      <ShieldCheck className="mr-1 h-3 w-3" />
                      {user?.role}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between border-b border-hairline py-1.5">
                    <span className="text-ink-500">Open referrals</span>
                    <Badge variant="sand">
                      {totals!.openRequests + totals!.inReviewRequests} open
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-ink-500">Resolution rate</span>
                    <Badge variant="olive">{totals!.resolutionRatePercent}% resolved</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
