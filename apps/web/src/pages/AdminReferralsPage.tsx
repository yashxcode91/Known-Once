import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { fetchAdminServices, fetchReferrals, updateReferral } from '@/services/admin.service';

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

export function AdminReferralsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const referralsQuery = useQuery({
    queryKey: ['admin-referrals'],
    queryFn: fetchReferrals,
  });

  const servicesQuery = useQuery({
    queryKey: ['admin-services'],
    queryFn: fetchAdminServices,
  });

  const activeServices = useMemo(
    () => (servicesQuery.data ?? []).filter((service) => service.isActive),
    [servicesQuery.data],
  );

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
        (referral.serviceName ?? '').toLowerCase().includes(term)
      );
    });
  }, [referrals, search, statusFilter, categoryFilter, overdueOnly]);

  return (
    <DashboardLayout
      title="Referral oversight"
      subtitle="Every student support request, its owner, and its current status"
      primaryActionLabel="Outcomes & reports"
      primaryActionTo="/dashboard/admin/outcomes"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/admin"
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
                      ? 'inline-flex items-center gap-1.5 rounded-full bg-olive-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-olive-700'
                      : 'inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:bg-row'
                  }
                >
                  {filter.label}
                  <span
                    className={
                      isActive
                        ? 'rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums'
                        : 'rounded-full bg-row px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-ink-500'
                    }
                  >
                    {count}
                  </span>
                </button>
              );
            })}
            {overdueCount > 0 && (
              <button
                type="button"
                onClick={() => setOverdueOnly((prev) => !prev)}
                aria-pressed={overdueOnly}
                className={
                  overdueOnly
                    ? 'inline-flex items-center gap-1.5 rounded-full bg-terracotta-600 px-3 py-1.5 text-xs font-medium text-white transition-colors'
                    : 'inline-flex items-center gap-1.5 rounded-full border border-terracotta-500/30 bg-terracotta-50 px-3 py-1.5 text-xs font-medium text-terracotta-600 transition-colors hover:bg-terracotta-500/10'
                }
              >
                {overdueCount} overdue (7d+)
              </button>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void referralsQuery.refetch()}
            disabled={referralsQuery.isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${referralsQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <Card>
          <CardContent className="grid gap-3 pt-5 sm:grid-cols-[1fr_240px]">
            <Input
              type="search"
              placeholder="Search by student, title, or service…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search referrals"
            />
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="ALL">All categories</option>
              {SUPPORT_REQUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
          </CardContent>
        </Card>

        {referralsQuery.isLoading ? (
          <LoadingState label="Loading referrals…" />
        ) : referralsQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load referrals. Please try again." />
            <Button variant="outline" size="sm" onClick={() => referralsQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <ClipboardList className="mx-auto h-5 w-5 text-ink-400" />
              <p className="mt-3 text-sm font-medium text-ink-900">No referrals match</p>
              <p className="mt-1 text-xs text-ink-500">
                {referrals.length === 0
                  ? 'Student support requests will appear here as soon as they are submitted.'
                  : 'Try a different search or filter.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((referral) => (
              <ReferralRow
                key={referral.id}
                referral={referral}
                services={activeServices.map((s) => ({ slug: s.slug, name: s.name }))}
                onSaved={async (message) => {
                  setErrorMessage(null);
                  setSuccessMessage(message);
                  await queryClient.invalidateQueries({ queryKey: ['admin-referrals'] });
                  await queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
                }}
                onError={(message) => {
                  setSuccessMessage(null);
                  setErrorMessage(message);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function ReferralRow({
  referral,
  services,
  onSaved,
  onError,
}: {
  referral: AdminReferral;
  services: { slug: string; name: string }[];
  onSaved: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [status, setStatus] = useState<SupportRequestStatus>(referral.status);
  const [serviceId, setServiceId] = useState(referral.serviceId ?? '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setStatus(referral.status);
    setServiceId(referral.serviceId ?? '');
  }, [referral.status, referral.serviceId]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateReferral(referral.id, {
        status,
        serviceId: serviceId || null,
      }),
    onSuccess: async () => {
      await onSaved(`“${referral.title}” updated.`);
    },
    onError: (err) => {
      onError(err instanceof ApiError ? err.message : 'Unable to update this referral.');
    },
    onSettled: () => setIsSaving(false),
  });

  const handleSave = () => {
    setIsSaving(true);
    saveMutation.mutate();
  };

  return (
    <Card className="transition-shadow hover:shadow-[0_4px_16px_rgba(34,37,32,0.06)]">
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink-900">{referral.title}</p>
              <Badge variant={statusVariant(referral.status)}>
                {REQUEST_STATUS_LABELS[referral.status]}
              </Badge>
              {referral.isOverdue && <Badge variant="terracotta">Overdue 7d+</Badge>}
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-500">
              {referral.description}
            </p>
          </div>
          <p className="shrink-0 text-[11px] text-ink-400">
            {formatRequestDate(referral.createdAt)}
            {referral.resolvedAt ? ` · resolved ${formatRequestDate(referral.resolvedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
          <span>
            <span className="font-medium text-ink-900">{referral.student.fullName}</span> ·{' '}
            {referral.student.email}
          </span>
          <span>
            {CATEGORY_LABELS[referral.category]}
            {referral.serviceName ? ` · ${referral.serviceName}` : ' · No service routed yet'}
          </span>
          <span>{URGENCY_LABELS[referral.urgency as SupportRequestUrgency]} priority</span>
          {referral.student.department && (
            <span>
              {referral.student.department}
              {referral.student.yearOfStudy ? ` · Year ${referral.student.yearOfStudy}` : ''}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-hairline pt-3 md:flex-row md:flex-wrap md:items-center">
          <Select
            wrapperClassName="w-full md:w-44"
            aria-label="Referral status"
            value={status}
            onChange={(event) => setStatus(event.target.value as SupportRequestStatus)}
          >
            {SUPPORT_REQUEST_STATUSES.map((value) => (
              <option key={value} value={value}>
                {REQUEST_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            wrapperClassName="w-full md:w-64"
            aria-label="Routed service"
            value={serviceId}
            onChange={(event) => setServiceId(event.target.value)}
          >
            <option value="">No service routed</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.name}
              </option>
            ))}
          </Select>
          <Button size="sm" className="shrink-0 self-start md:self-auto" disabled={isSaving} onClick={handleSave}>
            {isSaving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
