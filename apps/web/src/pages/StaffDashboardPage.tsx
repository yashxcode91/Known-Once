import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  APPOINTMENT_MODE_LABELS,
  CATEGORY_LABELS,
  REQUEST_STATUS_LABELS,
  ROLE_LABELS,
  URGENCY_LABELS,
  type AdminReferral,
  type SupportRequestStatus,
} from '@student-wellbeing/shared';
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
import {
  AppointmentDateBlock,
  FormError,
  FormSuccess,
  LoadingState,
  formatAppointmentDateTime,
  formatRequestDate,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import {
  fetchStaffDashboard,
  invalidateCrossPortalQueries,
  updateStaffReferral,
} from '@/services/staff.service';

const CATEGORY_COLORS = ['#4F6340', '#5F757E', '#C49645', '#B85D52', '#8F9B82', '#A5B29E'];

export function StaffDashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [selectedReferral, setSelectedReferral] = useState<AdminReferral | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ['staff-dashboard'],
    queryFn: fetchStaffDashboard,
  });

  const triageMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SupportRequestStatus }) =>
      updateStaffReferral(id, { status }),
    onSuccess: (updated) => {
      setStatusError(null);
      setStatusSuccess(
        `Updated "${updated.title}" to ${REQUEST_STATUS_LABELS[updated.status]}. Student and Admin views are synced.`,
      );
      setSelectedReferral((prev) => (prev?.id === updated.id ? updated : prev));
      invalidateCrossPortalQueries(queryClient);
    },
    onError: (err) => {
      setStatusSuccess(null);
      setStatusError(err instanceof ApiError ? err.message : 'Unable to update referral status.');
    },
  });

  const data = dashboardQuery.data;
  const counts = data?.counts;

  const visibleQueue = (data?.priorityQueue ?? []).filter((item) =>
    urgentOnly ? item.isOverdue || item.urgency === 'URGENT' || item.urgency === 'HIGH' : true,
  );

  const attentionRows: AttentionRow[] = visibleQueue.slice(0, 5).map((item) => ({
    title: `${item.title} · ${item.student.fullName}`,
    subtitle: `${CATEGORY_LABELS[item.category]} · ${
      URGENCY_LABELS[item.urgency as keyof typeof URGENCY_LABELS] ?? item.urgency
    } priority · ${item.serviceName ?? 'Unassigned service'}${item.isOverdue ? ' · Overdue' : ''}`,
    actionLabel: 'Inspect',
    onAction: () => {
      setSelectedReferral(item);
      setStatusError(null);
    },
  }));

  return (
    <DashboardLayout
      title="Support team workspace"
      subtitle="Live case coordination linked across student submissions and institutional oversight"
      primaryActionLabel={urgentOnly ? 'Showing urgent & overdue' : 'Urgent triage filter'}
      secondaryActionLabel="Service queue"
      onPrimaryAction={() => setUrgentOnly((prev) => !prev)}
      secondaryActionTo="/dashboard/staff/queue"
    >
      <div className="space-y-5">
        {dashboardQuery.isLoading && <LoadingState label="Loading support team workspace…" />}

        {dashboardQuery.isError && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <FormError message="Could not load live staff workspace metrics." />
              <Button variant="outline" size="sm" onClick={() => void dashboardQuery.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        <FormError message={statusError} />
        <FormSuccess message={statusSuccess} />

        {data && counts && (
          <>
            <KpiGrid
              stats={[
                {
                  label: 'Active support circles',
                  value: String(counts.activeSupportCircles),
                  caption: `${counts.openRequests} open · ${counts.inReviewRequests} in review`,
                  tone: 'olive',
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  label: 'Urgent & overdue queue',
                  value: String(counts.urgentOrHighRequests + counts.overdueRequests),
                  caption: `${counts.unassignedRequests} awaiting service routing`,
                  tone: counts.urgentOrHighRequests > 0 || counts.overdueRequests > 0 ? 'terracotta' : 'olive',
                  icon: <ClipboardList className="h-4 w-4" />,
                },
                {
                  label: 'Scheduled check-ins',
                  value: String(counts.scheduledAppointments),
                  caption: `${counts.completedAppointments} completed overall`,
                  tone: 'olive',
                  icon: <CalendarClock className="h-4 w-4" />,
                },
                {
                  label: 'Campus coverage',
                  value: `${counts.departmentCount} faculties`,
                  caption: `${counts.totalStudents} registered students · ${counts.resolvedRequests} resolved`,
                  tone: 'ink',
                  icon: <FolderKanban className="h-4 w-4" />,
                },
              ]}
            />

            <div className="grid gap-5 lg:grid-cols-2">
              <ShareBreakdownCard
                title="Active caseload · by support domain"
                subtitle="Live breakdown across student requests in Open or In review status"
                slices={
                  data.byCategory.length > 0
                    ? data.byCategory.map((item, idx) => ({
                        label: item.label,
                        value: item.count,
                        percent: `${item.percent}%`,
                        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                      }))
                    : [{ label: 'No active requests', value: 1, percent: '0%', color: '#E2E7DC' }]
                }
              />

              <CapacityPressureCard
                title="Campus service workload"
                items={data.services.slice(0, 6).map((service) => ({
                  label: service.name,
                  percent: service.capacityPercent,
                  tone: service.capacityPercent >= 90 ? 'terracotta' : 'olive',
                }))}
              />
            </div>

            {/* Staff action queue */}
            {attentionRows.length > 0 ? (
              <AttentionListCard
                title={
                  urgentOnly
                    ? 'Priority triage queue · Urgent & overdue only'
                    : 'Priority triage queue'
                }
                rows={attentionRows}
              />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {urgentOnly
                      ? 'Priority triage queue · Urgent & overdue only'
                      : 'Priority triage queue'}
                  </CardTitle>
                  <CardDescription>
                    {urgentOnly
                      ? 'No urgent or overdue referrals right now. Clear the urgent filter to view all open requests.'
                      : 'No active student referrals waiting for triage.'}
                  </CardDescription>
                </CardHeader>
              </Card>
            )}

            {selectedReferral && (
              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={selectedReferral.isOverdue ? 'terracotta' : 'olive'}>
                        {REQUEST_STATUS_LABELS[selectedReferral.status]}
                      </Badge>
                      <Badge variant="sand">{CATEGORY_LABELS[selectedReferral.category]}</Badge>
                      <span className="text-xs text-ink-500">
                        Submitted {formatRequestDate(selectedReferral.createdAt)}
                      </span>
                    </div>
                    <CardTitle className="mt-2 text-base">{selectedReferral.title}</CardTitle>
                    <CardDescription>
                      Student: <span className="font-medium text-ink-900">{selectedReferral.student.fullName}</span> (
                      {selectedReferral.student.email})
                      {selectedReferral.student.department ? ` · ${selectedReferral.student.department}` : ''}
                    </CardDescription>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedReferral(null)}
                    aria-label="Close detail"
                    className="rounded-md p-1 text-ink-500 hover:bg-row hover:text-ink-900 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="rounded-lg bg-row p-3.5 text-xs leading-relaxed text-ink-700">
                    {selectedReferral.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                    <div className="flex flex-wrap gap-2">
                      {selectedReferral.status === 'OPEN' && (
                        <Button
                          size="sm"
                          disabled={triageMutation.isPending}
                          onClick={() =>
                            triageMutation.mutate({ id: selectedReferral.id, status: 'IN_REVIEW' })
                          }
                        >
                          Accept to review
                        </Button>
                      )}
                      {selectedReferral.status !== 'RESOLVED' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={triageMutation.isPending}
                          onClick={() =>
                            triageMutation.mutate({ id: selectedReferral.id, status: 'RESOLVED' })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark resolved
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/dashboard/staff/queue?q=${encodeURIComponent(selectedReferral.student.fullName)}`,
                          )
                        }
                      >
                        Route or edit in queue
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Upcoming check-ins */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>Upcoming scheduled check-ins</CardTitle>
                    <CardDescription>Live student bookings across support desks</CardDescription>
                  </div>
                  <Link
                    to="/dashboard/staff/appointments"
                    className="inline-flex items-center gap-1 text-xs font-medium text-olive-700 hover:underline"
                  >
                    Manage all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {data.upcomingAppointments.length === 0 ? (
                    <p className="rounded-lg bg-row px-4 py-5 text-xs text-ink-500">
                      No upcoming scheduled appointments right now.
                    </p>
                  ) : (
                    data.upcomingAppointments.slice(0, 4).map((appt) => (
                      <div
                        key={appt.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-row px-3.5 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <AppointmentDateBlock iso={appt.scheduledAt} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink-900">
                              {appt.student.fullName} · {appt.serviceName}
                            </p>
                            <p className="truncate text-xs text-ink-500">
                              {formatAppointmentDateTime(appt.scheduledAt)} ·{' '}
                              {APPOINTMENT_MODE_LABELS[appt.mode]}
                            </p>
                          </div>
                        </div>
                        <Badge variant="olive">Scheduled</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Staff account & cross-portal quick links */}
              <Card>
                <CardHeader>
                  <CardTitle>Staff coordinator profile & portals</CardTitle>
                  <CardDescription>
                    Connected session synced with Student and Admin records
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between border-b border-hairline pb-2.5 text-sm">
                    <span className="text-ink-500">Name</span>
                    <span className="font-medium text-ink-900">{data.staffMember.fullName}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-hairline pb-2.5 text-sm">
                    <span className="text-ink-500">Department</span>
                    <span className="font-medium text-ink-900">
                      {data.staffMember.departmentName ?? 'Cross-faculty coordination'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-hairline pb-2.5 text-sm">
                    <span className="text-ink-500">Role policy</span>
                    <Badge variant="olive" className="gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      {ROLE_LABELS[data.staffMember.role]}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Link to="/dashboard/staff/collaboration">
                      <Button variant="outline" size="sm" className="w-full justify-between">
                        Faculty collaboration
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Link to="/dashboard/staff/students">
                      <Button variant="outline" size="sm" className="w-full justify-between">
                        Student directory
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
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
