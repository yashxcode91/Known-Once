import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, RefreshCw, Settings, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  SUPPORT_REQUEST_CATEGORIES,
  type AdminServiceConfig,
  type SupportRequestCategory,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { CategoryIcon } from '@/components/student/CategoryIcon';
import {
  FieldLabel,
  FormError,
  FormSuccess,
  LoadingState,
  Select,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  createAdminService,
  deleteAdminService,
  fetchAdminServices,
  updateAdminService,
} from '@/services/admin.service';

function CapacityBar({ percent }: { percent: number }) {
  const isHigh = percent >= 90;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-ink-400">Capacity utilisation</span>
        <span className={cn('font-medium tabular-nums', isHigh ? 'text-terracotta-600' : 'text-ink-500')}>
          {percent}% used
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-row">
        <div
          className={cn('h-full rounded-full transition-all', isHigh ? 'bg-terracotta-500' : 'bg-olive-500')}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}

export function AdminServicesPage() {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'LIVE' | 'HIDDEN'>('ALL');

  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('MENTAL_WELLBEING');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [contact, setContact] = useState('');
  const [capacityPercent, setCapacityPercent] = useState('0');
  const [sortOrder, setSortOrder] = useState('0');
  const [isCreating, setIsCreating] = useState(false);

  const servicesQuery = useQuery({
    queryKey: ['admin-services'],
    queryFn: fetchAdminServices,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-services'] });
    await queryClient.invalidateQueries({ queryKey: ['student-directory'] });
    await queryClient.invalidateQueries({ queryKey: ['student-portal-overview'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
  };

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (name.trim().length < 2) {
      setErrorMessage('Service name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setErrorMessage('Description must be at least 10 characters.');
      return;
    }
    if (!location.trim() || !contact.trim()) {
      setErrorMessage('Location and contact are required.');
      return;
    }
    setIsCreating(true);
    try {
      const created = await createAdminService({
        name: name.trim(),
        category: category as SupportRequestCategory,
        description: description.trim(),
        location: location.trim(),
        contact: contact.trim(),
        capacityPercent: Number(capacityPercent) || 0,
        sortOrder: Number(sortOrder) || 0,
        isActive: true,
      });
      setSuccessMessage(`“${created.name}” created and is now live in the student directory.`);
      setName('');
      setDescription('');
      setLocation('');
      setContact('');
      setCapacityPercent('0');
      setSortOrder('0');
      setShowCreateForm(false);
      await invalidate();
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to create this service.');
    } finally {
      setIsCreating(false);
    }
  };

  const services = servicesQuery.data ?? [];
  const filteredServices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return services.filter((service) => {
      if (categoryFilter !== 'ALL' && service.category !== categoryFilter) return false;
      if (visibilityFilter === 'LIVE' && !service.isActive) return false;
      if (visibilityFilter === 'HIDDEN' && service.isActive) return false;
      if (!term) return true;
      return (
        service.name.toLowerCase().includes(term) ||
        service.description.toLowerCase().includes(term) ||
        service.location.toLowerCase().includes(term) ||
        service.contact.toLowerCase().includes(term)
      );
    });
  }, [services, search, categoryFilter, visibilityFilter]);
  const isCreateOpen = showCreateForm || (services.length === 0 && !servicesQuery.isLoading);

  return (
    <DashboardLayout
      title="Service configuration"
      subtitle="The live support-service catalog students can book and request"
      primaryActionLabel="Departments & capacity"
      primaryActionTo="/dashboard/admin/departments"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/admin"
    >
      <div className="space-y-5">
        <FormError message={errorMessage} />
        <FormSuccess message={successMessage} />

        <Card>
          <CardContent className="flex flex-col gap-3 pt-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_200px_150px]">
              <Input
                type="search"
                placeholder="Search services by name, location, or contact…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search services"
              />
              <Select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="ALL">All categories</option>
                {SUPPORT_REQUEST_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {CATEGORY_LABELS[value]}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by visibility"
                value={visibilityFilter}
                onChange={(event) => setVisibilityFilter(event.target.value as 'ALL' | 'LIVE' | 'HIDDEN')}
              >
                <option value="ALL">All statuses</option>
                <option value="LIVE">Live only</option>
                <option value="HIDDEN">Hidden only</option>
              </Select>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void servicesQuery.refetch()}
                disabled={servicesQuery.isFetching}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${servicesQuery.isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              {services.length > 0 && (
                <Button size="sm" onClick={() => setShowCreateForm((prev) => !prev)}>
                  <Plus className="h-3.5 w-3.5" />
                  {showCreateForm ? 'Hide form' : 'Add service'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {isCreateOpen && (
        <Card>
          <CardHeader>
            <CardTitle>Add a service</CardTitle>
            <CardDescription>
              New services appear immediately in the student Support directory, request routing,
              and appointment booking. The web address (slug) is generated from the name.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-1">
            <form onSubmit={onCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="svc-name">Service name</FieldLabel>
                  <Input
                    id="svc-name"
                    type="text"
                    placeholder="e.g. Writing Centre"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="svc-category">Category</FieldLabel>
                  <Select
                    id="svc-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    {SUPPORT_REQUEST_CATEGORIES.map((value) => (
                      <option key={value} value={value}>
                        {CATEGORY_LABELS[value]}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="svc-description">Description</FieldLabel>
                <Textarea
                  id="svc-description"
                  rows={3}
                  placeholder="What this service offers students…"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="svc-location">Location</FieldLabel>
                  <Input
                    id="svc-location"
                    type="text"
                    placeholder="e.g. Library Level 2"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="svc-contact">Contact</FieldLabel>
                  <Input
                    id="svc-contact"
                    type="text"
                    placeholder="e.g. writing@university.edu"
                    value={contact}
                    onChange={(event) => setContact(event.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="svc-capacity">Capacity utilisation %</FieldLabel>
                  <Input
                    id="svc-capacity"
                    type="number"
                    min={0}
                    max={100}
                    value={capacityPercent}
                    onChange={(event) => setCapacityPercent(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="svc-sort">Display order</FieldLabel>
                  <Input
                    id="svc-sort"
                    type="number"
                    min={0}
                    max={999}
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" disabled={isCreating}>
                <Plus className="h-3.5 w-3.5" />
                {isCreating ? 'Creating…' : 'Create service'}
              </Button>
            </form>
          </CardContent>
        </Card>
        )}

        {servicesQuery.isLoading ? (
          <LoadingState label="Loading services…" />
        ) : servicesQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load services. Please try again." />
            <Button variant="outline" size="sm" onClick={() => servicesQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : filteredServices.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <Settings className="mx-auto h-5 w-5 text-ink-400" />
              <p className="mt-3 text-sm font-medium text-ink-900">
                {services.length === 0 ? 'No services configured' : 'No services match your filters'}
              </p>
              <p className="mt-1 text-xs text-ink-500">
                {services.length === 0
                  ? 'Add your first university support service above.'
                  : 'Try adjusting the search or category filter.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {filteredServices.map((service) => (
              <ServiceConfigCard
                key={service.slug}
                service={service}
                isEditing={editingSlug === service.slug}
                onEdit={() => setEditingSlug(service.slug)}
                onCancelEdit={() => setEditingSlug(null)}
                onSaved={async (message) => {
                  setEditingSlug(null);
                  setErrorMessage(null);
                  setSuccessMessage(message);
                  await invalidate();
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

function ServiceConfigCard({
  service,
  isEditing,
  onEdit,
  onCancelEdit,
  onSaved,
  onError,
}: {
  service: AdminServiceConfig;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaved: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: () => deleteAdminService(service.slug),
    onSuccess: async () => {
      await onSaved(`“${service.name}” deleted.`);
    },
    onError: (err) => {
      setConfirmingDelete(false);
      onError(err instanceof ApiError ? err.message : 'Unable to delete this service.');
    },
  });

  return (
    <Card
      className={cn(
        'transition-shadow hover:shadow-[0_4px_16px_rgba(34,37,32,0.06)]',
        isEditing && 'lg:col-span-2',
        !service.isActive && 'opacity-70',
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <CategoryIcon category={service.category} />
            <div className="min-w-0">
              <CardTitle className="truncate text-base">{service.name}</CardTitle>
              <CardDescription>
                <span className="font-mono text-[11px]">{service.slug}</span>
                {` · ${service.location}`}
              </CardDescription>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <Badge variant="olive">{CATEGORY_LABELS[service.category]}</Badge>
            <Badge variant={service.isActive ? 'olive' : 'terracotta'}>
              {service.isActive ? 'Live' : 'Hidden'}
            </Badge>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-500">{service.description}</p>
        <p className="text-[11px] text-ink-400">
          {service.contact} · display order {service.sortOrder}
        </p>
      </CardHeader>
      <CardContent className="space-y-4 pt-1">
        <CapacityBar percent={service.capacityPercent} />

        {isEditing ? (
          <ServiceEditForm
            service={service}
            onCancel={onCancelEdit}
            onSaved={onSaved}
            onError={onError}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            {confirmingDelete ? (
              <>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Confirm delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                  Keep
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ServiceEditForm({
  service,
  onCancel,
  onSaved,
  onError,
}: {
  service: AdminServiceConfig;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(service.name);
  const [category, setCategory] = useState<string>(service.category);
  const [description, setDescription] = useState(service.description);
  const [location, setLocation] = useState(service.location);
  const [contact, setContact] = useState(service.contact);
  const [capacityPercent, setCapacityPercent] = useState(String(service.capacityPercent));
  const [sortOrder, setSortOrder] = useState(String(service.sortOrder));
  const [isActive, setIsActive] = useState(service.isActive ? 'true' : 'false');
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await updateAdminService(service.slug, {
        name: name.trim(),
        category: category as SupportRequestCategory,
        description: description.trim(),
        location: location.trim(),
        contact: contact.trim(),
        capacityPercent: Number(capacityPercent) || 0,
        sortOrder: Number(sortOrder) || 0,
        isActive: isActive === 'true',
      });
      await onSaved(`“${service.name}” updated.`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Unable to save this service.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg bg-row px-4 py-3.5">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-700">
        <Settings className="h-3.5 w-3.5 text-olive-700" />
        Editing <span className="font-mono">{service.slug}</span> (the slug itself never changes)
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor={`edit-svc-name-${service.slug}`}>Name</FieldLabel>
          <Input
            id={`edit-svc-name-${service.slug}`}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`edit-svc-category-${service.slug}`}>Category</FieldLabel>
          <Select
            id={`edit-svc-category-${service.slug}`}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {SUPPORT_REQUEST_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <FieldLabel htmlFor={`edit-svc-desc-${service.slug}`}>Description</FieldLabel>
        <Textarea
          id={`edit-svc-desc-${service.slug}`}
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor={`edit-svc-location-${service.slug}`}>Location</FieldLabel>
          <Input
            id={`edit-svc-location-${service.slug}`}
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`edit-svc-contact-${service.slug}`}>Contact</FieldLabel>
          <Input
            id={`edit-svc-contact-${service.slug}`}
            type="text"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <FieldLabel htmlFor={`edit-svc-capacity-${service.slug}`}>Capacity %</FieldLabel>
          <Input
            id={`edit-svc-capacity-${service.slug}`}
            type="number"
            min={0}
            max={100}
            value={capacityPercent}
            onChange={(event) => setCapacityPercent(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`edit-svc-sort-${service.slug}`}>Display order</FieldLabel>
          <Input
            id={`edit-svc-sort-${service.slug}`}
            type="number"
            min={0}
            max={999}
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`edit-svc-active-${service.slug}`}>Visibility</FieldLabel>
          <Select
            id={`edit-svc-active-${service.slug}`}
            value={isActive}
            onChange={(event) => setIsActive(event.target.value)}
          >
            <option value="true">Live in student directory</option>
            <option value="false">Hidden from students</option>
          </Select>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save changes'}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
