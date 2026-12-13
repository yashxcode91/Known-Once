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

          </>
        )}
      </div>
    </DashboardLayout>
  );
}
