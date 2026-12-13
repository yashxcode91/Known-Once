import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, RefreshCw } from 'lucide-react';
import {
  CATEGORY_LABELS,
  REQUEST_STATUS_LABELS,
  SUPPORT_REQUEST_CATEGORIES,
  SUPPORT_REQUEST_STATUSES,
  URGENCY_LABELS,
  type AdminReferral,
  type SupportRequestStatus,
  type SupportRequestUrgency,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  FormError,
  FormSuccess,
  LoadingState,
  Select,
  formatRequestDate,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import {
  fetchStaffReferrals,
  fetchStaffServices,
  invalidateCrossPortalQueries,
  updateStaffReferral,
} from '@/services/staff.service';

type StatusFilter = 'ALL' | SupportRequestStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_REVIEW', label: 'In review' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function statusVariant(status: SupportRequestStatus): 'olive' | 'sand' | 'terracotta' {
  if (status === 'CANCELLED') return 'terracotta';
  if (status === 'IN_REVIEW') return 'sand';
  return 'olive';
}

export function StaffQueuePage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setSearch(initialQuery);
  }, [initialQuery]);

  const referralsQuery = useQuery({
    queryKey: ['staff-referrals'],
    queryFn: fetchStaffReferrals,
  });

  const servicesQuery = useQuery({
    queryKey: ['staff-services'],
    queryFn: fetchStaffServices,
  });

  const activeServices = servicesQuery.data ?? [];
  const referrals = referralsQuery.data ?? [];
  const overdueCount = referrals.filter((r) => r.isOverdue).length;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return referrals.filter((referral) => {
      if (statusFilter !== 'ALL' && referral.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && referral.category !== categoryFilter) return false;
      if (overdueOnly && !referral.isOverdue) return false;
      if (!term) return true;
      return (
        referral.title.toLowerCase().includes(term) ||
        referral.description.toLowerCase().includes(term) ||
        referral.student.fullName.toLowerCase().includes(term) ||
        referral.student.email.toLowerCase().includes(term) ||
        (referral.student.department ?? '').toLowerCase().includes(term) ||
        (referral.serviceName ?? '').toLowerCase().includes(term)
      );
    });
  }, [referrals, search, statusFilter, categoryFilter, overdueOnly]);

  return (
    <DashboardLayout
      title="Service queue"
      subtitle="Live student referrals—changes reflect immediately on Student and Admin dashboards"
      primaryActionLabel="Appointments"
      primaryActionTo="/dashboard/staff/appointments"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/staff"
    >
      <div className="space-y-5">
        <FormError message={errorMessage} />
        <FormSuccess message={successMessage} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((filter) => {
              const count =
                filter.value === 'ALL'
                  ? referrals.length
                  : referrals.filter((r) => r.status === filter.value).length;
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
            onClick={() => setOverdueOnly((v) => !v)}
            aria-pressed={overdueOnly}
            className={
              overdueOnly
                ? 'inline-flex items-center gap-1.5 rounded-full bg-terracotta-600 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer'
                : 'inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:bg-row cursor-pointer'
            }
          >
            <span>Overdue (&gt;7 days)</span>
            <span className={overdueOnly ? 'text-white/85' : 'text-terracotta-600'}>
              {overdueCount}
            </span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            placeholder="Search student, title, faculty, or service…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search referrals"
          />
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="ALL">All categories</option>
            {SUPPORT_REQUEST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </Select>
          <div className="flex items-center justify-end text-xs text-ink-500">
            Showing {filtered.length} of {referrals.length} referrals
          </div>
        </div>

        {referralsQuery.isLoading && <LoadingState label="Loading live service queue…" />}

        {referralsQuery.isError && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <FormError message="Could not load the service queue." />
              <Button variant="outline" size="sm" onClick={() => void referralsQuery.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {!referralsQuery.isLoading && !referralsQuery.isError && filtered.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-start gap-2 p-6">
              <ClipboardList className="h-6 w-6 text-olive-600" />
              <p className="text-sm font-medium text-ink-900">
                {referrals.length === 0
                  ? 'No student referrals have been submitted yet.'
                  : 'No referrals match the selected filters.'}
              </p>
              <p className="text-xs text-ink-500">
                When a student creates a support request, it appears here immediately for triage and
                routing.
              </p>
            </CardContent>
          </Card>
        )}

        {filtered.length > 0 && (
          <div className="space-y-3">
            {filtered.map((referral) => (
              <StaffReferralCard
                key={referral.id}
                referral={referral}
                services={activeServices}
                onUpdated={(msg) => {
                  setErrorMessage(null);
                  setSuccessMessage(msg);
                  invalidateCrossPortalQueries(queryClient);
                }}
                onError={(msg) => {
                  setSuccessMessage(null);
                  setErrorMessage(msg);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function StaffReferralCard({
  referral,
  services,
  onUpdated,
  onError,
}: {
  referral: AdminReferral;
  services: Array<{ slug: string; name: string }>;
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [status, setStatus] = useState<SupportRequestStatus>(referral.status);
  const [serviceId, setServiceId] = useState<string>(referral.serviceId ?? '');

  useEffect(() => {
    setStatus(referral.status);
    setServiceId(referral.serviceId ?? '');
  }, [referral.status, referral.serviceId]);

  const updateMutation = useMutation({
    mutationFn: (payload: { status?: SupportRequestStatus; serviceId?: string | null }) =>
      updateStaffReferral(referral.id, payload),
    onSuccess: (updated) => {
      onUpdated(
        `Updated "${updated.title}" to ${REQUEST_STATUS_LABELS[updated.status]} (synced with Student & Admin).`,
      );
    },
    onError: (err) => {
      onError(err instanceof ApiError ? err.message : 'Unable to update referral.');
    },
  });

  const dirty = status !== referral.status || (serviceId || null) !== referral.serviceId;
  const urgencyLabel = URGENCY_LABELS[referral.urgency as SupportRequestUrgency] ?? referral.urgency;

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink-900">{referral.title}</p>
              <Badge variant={statusVariant(referral.status)}>
                {REQUEST_STATUS_LABELS[referral.status]}
              </Badge>
              {referral.isOverdue && <Badge variant="terracotta">Overdue</Badge>}
            </div>
            <p className="text-xs text-ink-500">
              <span className="font-medium text-ink-700">{referral.student.fullName}</span> ·{' '}
              {referral.student.email}
              {referral.student.department ? ` · ${referral.student.department}` : ''}
              {referral.student.yearOfStudy ? ` · Year ${referral.student.yearOfStudy}` : ''}
            </p>
            <p className="text-xs leading-relaxed text-ink-700">{referral.description}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-ink-500">
              <span>Category: {CATEGORY_LABELS[referral.category]}</span>
              <span>Urgency: {urgencyLabel}</span>
              <span>Submitted {formatRequestDate(referral.createdAt)}</span>
              {referral.preferredContact && <span>Contact: {referral.preferredContact}</span>}
              {referral.resolvedAt && <span>Resolved {formatRequestDate(referral.resolvedAt)}</span>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {referral.status === 'OPEN' && (
              <Button
                variant="outline"
                size="sm"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate({ status: 'IN_REVIEW' })}
              >
                Accept
              </Button>
            )}
            {referral.status !== 'RESOLVED' && referral.status !== 'CANCELLED' && (
              <Button
                variant="secondary"
                size="sm"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate({ status: 'RESOLVED' })}
              >
                Resolve
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-3 border-t border-hairline pt-3 sm:grid-cols-[180px_1fr_auto] sm:items-center">
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as SupportRequestStatus)}
            aria-label={`Status for ${referral.title}`}
          >
            {SUPPORT_REQUEST_STATUSES.map((value) => (
              <option key={value} value={value}>
                {REQUEST_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>

          <Select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            aria-label={`Support service for ${referral.title}`}
          >
            <option value="">Unassigned service</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.name}
              </option>
            ))}
          </Select>

          <Button
            size="sm"
            disabled={!dirty || updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({
                status,
                serviceId: serviceId || null,
              })
            }
          >
            {updateMutation.isPending ? 'Saving…' : 'Save update'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
