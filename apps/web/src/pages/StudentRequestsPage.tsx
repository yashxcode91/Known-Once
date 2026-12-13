import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MessageSquareHeart } from 'lucide-react';
import {
  createSupportRequestSchema,
  CATEGORY_LABELS,
  REQUEST_STATUS_LABELS,
  SUPPORT_SERVICES,
  SUPPORT_REQUEST_CATEGORIES,
  SUPPORT_REQUEST_URGENCIES,
  URGENCY_LABELS,
  type CreateSupportRequestInput,
  type SafeSupportRequest,
  type SupportRequestStatus,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  FieldLabel,
  FormError,
  FormSuccess,
  LoadingState,
  Select,
  formatRequestDate,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import {
  cancelSupportRequest,
  createSupportRequest,
  fetchStudentDirectory,
  fetchSupportRequests,
} from '@/services/student.service';

type StatusFilter = 'ALL' | SupportRequestStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All requests' },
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

export function StudentRequestsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');

  const directoryQuery = useQuery({
    queryKey: ['student-directory'],
    queryFn: fetchStudentDirectory,
  });
  const services = directoryQuery.data ?? SUPPORT_SERVICES;

  const requestsQuery = useQuery({
    queryKey: ['student-support-requests'],
    queryFn: fetchSupportRequests,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateSupportRequestInput>({
    resolver: zodResolver(createSupportRequestSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'MENTAL_WELLBEING',
      serviceId: searchParams.get('service') ?? '',
      urgency: 'NORMAL',
      preferredContact: undefined,
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelSupportRequest(id),
    onSuccess: async () => {
      setErrorMessage(null);
      setSuccessMessage('Support request cancelled.');
      await queryClient.invalidateQueries({ queryKey: ['student-support-requests'] });
      await queryClient.invalidateQueries({ queryKey: ['student-portal-overview'] });
    },
    onError: (err) => {
      setSuccessMessage(null);
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to cancel that request. Please try again.',
      );
    },
  });

  const onSubmit = async (data: CreateSupportRequestInput) => {
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      await createSupportRequest(data);
      setSuccessMessage('Your support request has been submitted. A university service will follow up.');
      reset({
        title: '',
        description: '',
        category: 'MENTAL_WELLBEING',
        serviceId: '',
        urgency: 'NORMAL',
        preferredContact: undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['student-support-requests'] });
      await queryClient.invalidateQueries({ queryKey: ['student-portal-overview'] });
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to submit your request. Please try again.');
    }
  };

  const filteredRequests = useMemo<SafeSupportRequest[]>(() => {
    const all = requestsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    return all.filter((request) => {
      if (statusFilter !== 'ALL' && request.status !== statusFilter) return false;
      if (!term) return true;
      return (
        request.title.toLowerCase().includes(term) ||
        request.description.toLowerCase().includes(term) ||
        (request.serviceName ?? '').toLowerCase().includes(term)
      );
    });
  }, [requestsQuery.data, search, statusFilter]);

  return (
    <DashboardLayout
      title="Support requests"
      subtitle="Ask university services for coordinated help and track each request"
      primaryActionLabel="Browse support directory"
      primaryActionTo="/dashboard/student/directory"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/student"
    >
      <div className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Request coordinated support</CardTitle>
              <CardDescription>
                Tell us what you need help with — the right university service will pick it up from here.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-1">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <FieldLabel htmlFor="request-title">What do you need help with?</FieldLabel>
                  <Input
                    id="request-title"
                    type="text"
                    placeholder="e.g. Feeling overwhelmed by coursework"
                    error={errors.title?.message}
                    {...register('title')}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="request-category">Support category</FieldLabel>
                    <Select id="request-category" error={errors.category?.message} {...register('category')}>
                      {SUPPORT_REQUEST_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {CATEGORY_LABELS[category]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="request-service">University service (optional)</FieldLabel>
                    <Select id="request-service" error={errors.serviceId?.message} {...register('serviceId')}>
                      <option value="">No preference — route me to the right team</option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="request-urgency">Urgency</FieldLabel>
                    <Select id="request-urgency" error={errors.urgency?.message} {...register('urgency')}>
                      {SUPPORT_REQUEST_URGENCIES.map((urgency) => (
                        <option key={urgency} value={urgency}>
                          {URGENCY_LABELS[urgency]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="request-contact">Preferred contact</FieldLabel>
                    <Select id="request-contact" error={errors.preferredContact?.message} {...register('preferredContact')}>
                      <option value="">No preference</option>
                      <option value="EMAIL">Email</option>
                      <option value="PHONE">Phone</option>
                      <option value="IN_PERSON">In person</option>
                    </Select>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="request-description">Describe your situation</FieldLabel>
                  <Textarea
                    id="request-description"
                    rows={5}
                    placeholder="Share a little context so the right team can help you quickly…"
                    error={errors.description?.message}
                    {...register('description')}
                  />
                </div>

                <FormError message={errorMessage} />
                <FormSuccess message={successMessage} />

                <Button type="submit" disabled={isSubmitting}>
                  <MessageSquareHeart className="h-3.5 w-3.5" />
                  {isSubmitting ? 'Submitting…' : 'Submit support request'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How requests work</CardTitle>
              <CardDescription>From submission to a named support circle</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1 text-xs leading-relaxed text-ink-500">
              <p>
                <span className="font-semibold text-ink-900">1. You submit.</span> Your request is
                saved securely to your account.
              </p>
              <p>
                <span className="font-semibold text-ink-900">2. A team reviews it.</span> Requests
                move from <em>Open</em> to <em>In review</em> once a service picks them up.
              </p>
              <p>
                <span className="font-semibold text-ink-900">3. Support is coordinated.</span> You
                can cancel an open request at any time from this page.
              </p>
              <div className="rounded-lg bg-row px-4 py-3">
                <p className="font-medium text-ink-900">In an emergency?</p>
                <p className="mt-1">
                  This portal is not for emergencies. If you are at immediate risk, contact your
                  local emergency number or campus security.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your support requests</CardTitle>
            <CardDescription>
              {requestsQuery.data ? `${requestsQuery.data.length} request(s) on your account` : 'Requests you have submitted'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <Input
              type="search"
              placeholder="Search your requests…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search support requests"
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((filter) => {
                const count =
                  filter.value === 'ALL'
                    ? (requestsQuery.data?.length ?? 0)
                    : (requestsQuery.data?.filter((r) => r.status === filter.value).length ?? 0);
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
            </div>

            {requestsQuery.isLoading ? (
              <LoadingState label="Loading your support requests…" />
            ) : requestsQuery.isError ? (
              <div className="space-y-3">
                <FormError message="Unable to load your support requests. Please try again." />
                <Button variant="outline" size="sm" onClick={() => requestsQuery.refetch()}>
                  Retry
                </Button>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="rounded-lg bg-row px-4 py-8 text-center">
                <p className="text-sm font-medium text-ink-900">No support requests found</p>
                <p className="mt-1 text-xs text-ink-500">
                  {requestsQuery.data?.length
                    ? 'Try a different search or status filter.'
                    : 'Submit your first request above, or browse the support directory first.'}
                </p>
                {!requestsQuery.data?.length && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => navigate('/dashboard/student/directory')}
                  >
                    Browse support directory
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((request) => (
                  <div
                    key={request.id}
                    className="flex flex-col gap-3 rounded-lg bg-row px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-ink-900">{request.title}</p>
                        <Badge variant={statusVariant(request.status)}>
                          {REQUEST_STATUS_LABELS[request.status]}
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-500">
                        {request.description}
                      </p>
                      <p className="mt-2 text-[11px] text-ink-400">
                        {CATEGORY_LABELS[request.category]}
                        {request.serviceName ? ` · ${request.serviceName}` : ''}
                        {` · ${URGENCY_LABELS[request.urgency]} priority · ${formatRequestDate(request.createdAt)}`}
                      </p>
                    </div>
                    {(request.status === 'OPEN' || request.status === 'IN_REVIEW') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 self-start sm:self-auto"
                        disabled={cancelMutation.isPending}
                        onClick={() => cancelMutation.mutate(request.id)}
                      >
                        Cancel request
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
