import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import {
  APPOINTMENT_MODE_LABELS,
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatus,
  type StaffAppointment,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  AppointmentDateBlock,
  FormError,
  FormSuccess,
  LoadingState,
  Select,
  formatAppointmentDateTime,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import {
  fetchStaffAppointments,
  invalidateCrossPortalQueries,
  updateStaffAppointment,
} from '@/services/staff.service';

type StatusFilter = 'ALL' | AppointmentStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function statusVariant(status: AppointmentStatus): 'olive' | 'sand' | 'terracotta' {
  if (status === 'CANCELLED') return 'terracotta';
  if (status === 'COMPLETED') return 'sand';
  return 'olive';
}

export function StaffAppointmentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const appointmentsQuery = useQuery({
    queryKey: ['staff-appointments'],
    queryFn: fetchStaffAppointments,
  });

  const appointments = appointmentsQuery.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const now = Date.now();
    return appointments.filter((appt) => {
      if (statusFilter !== 'ALL' && appt.status !== statusFilter) return false;
      if (upcomingOnly && new Date(appt.scheduledAt).getTime() < now) return false;
      if (!term) return true;
      return (
        appt.student.fullName.toLowerCase().includes(term) ||
        appt.student.email.toLowerCase().includes(term) ||
        appt.serviceName.toLowerCase().includes(term) ||
        (appt.student.department ?? '').toLowerCase().includes(term) ||
        (appt.notes ?? '').toLowerCase().includes(term)
      );
    });
  }, [appointments, search, statusFilter, upcomingOnly]);

  return (
    <DashboardLayout
      title="Student check-ins & appointments"
      subtitle="Manage scheduled sessions and pre-session notes synced with Student and Admin views"
      primaryActionLabel="Service queue"
      primaryActionTo="/dashboard/staff/queue"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/staff"
    >
      <div className="space-y-5">
        <FormError message={errorMessage} />
        <FormSuccess message={successMessage} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter appointments by status">
            {STATUS_FILTERS.map((filter) => {
              const count =
                filter.value === 'ALL'
                  ? appointments.length
                  : appointments.filter((a) => a.status === filter.value).length;
              const isActive = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  aria-pressed={isActive}
                  className={
                    isActive
                      ? 'inline-flex items-center gap-1.5 rounded-full bg-olive-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-olive-700 cursor-pointer'
                      : 'inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:bg-row cursor-pointer'
                  }
                >
                  <span>{filter.label}</span>
                  <span className={isActive ? 'text-white/85' : 'text-ink-400'}>{count}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setUpcomingOnly((v) => !v)}
            aria-pressed={upcomingOnly}
            className={
              upcomingOnly
                ? 'inline-flex items-center gap-1.5 rounded-full bg-olive-600 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer'
                : 'inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:bg-row cursor-pointer'
            }
          >
            Upcoming only
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <Input
            placeholder="Search by student, email, service, faculty, or notes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search appointments"
          />
          <span className="text-xs text-ink-500">
            Showing {filtered.length} of {appointments.length} check-ins
          </span>
        </div>

        {appointmentsQuery.isLoading && <LoadingState label="Loading appointments…" />}

        {appointmentsQuery.isError && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <FormError message="Could not load student appointments." />
              <Button variant="outline" size="sm" onClick={() => void appointmentsQuery.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {!appointmentsQuery.isLoading && !appointmentsQuery.isError && filtered.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-start gap-2 p-6">
              <Calendar className="h-6 w-6 text-olive-600" />
              <p className="text-sm font-medium text-ink-900">
                {appointments.length === 0
                  ? 'No student appointments have been booked yet.'
                  : 'No appointments match your current filter.'}
              </p>
              <p className="text-xs text-ink-500">
                Bookings created in the Student portal appear here automatically for coordination.
              </p>
            </CardContent>
          </Card>
        )}

      </div>
    </DashboardLayout>
  );
}
