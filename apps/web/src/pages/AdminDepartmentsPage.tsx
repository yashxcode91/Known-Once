import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Pencil, Plus, RefreshCw } from 'lucide-react';
import {
  CATEGORY_LABELS,
  SUPPORT_REQUEST_CATEGORIES,
  type AdminDepartment,
  type SupportRequestCategory,
} from '@student-wellbeing/shared';
import { KpiGrid } from '@/components/dashboard/OverviewWidgets';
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
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  createDepartment,
  deactivateDepartment,
  fetchDepartments,
  updateDepartment,
} from '@/services/admin.service';

function CapacityBar({ percent }: { percent: number }) {
  const isHigh = percent >= 90;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-ink-400">Capacity utilisation</span>
        <span className={cn('font-medium tabular-nums', isHigh ? 'text-terracotta-600' : 'text-ink-500')}>
          {percent}%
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

export function AdminDepartmentsPage() {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [search, setSearch] = useState('');

  // Create form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<string>('');
  const [location, setLocation] = useState('');
  const [leadName, setLeadName] = useState('');
  const [description, setDescription] = useState('');
  const [capacityPercent, setCapacityPercent] = useState('0');
  const [isCreating, setIsCreating] = useState(false);

  const departmentsQuery = useQuery({
    queryKey: ['admin-departments'],
    queryFn: fetchDepartments,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-departments'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
  };

  const toggleActiveMutation = useMutation({
    mutationFn: async (department: AdminDepartment) => {
      if (department.isActive) {
        await deactivateDepartment(department.id);
      } else {
        await updateDepartment(department.id, { isActive: true });
      }
    },
    onSuccess: async (_data, department) => {
      setErrorMessage(null);
      setSuccessMessage(
        department.isActive
          ? `${department.name} has been deactivated.`
          : `${department.name} has been reactivated.`,
      );
      await invalidate();
    },
    onError: (err) => {
      setSuccessMessage(null);
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to update this department.');
    },
  });

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (name.trim().length < 2) {
      setErrorMessage('Department name must be at least 2 characters.');
      return;
    }
    if (code.trim().length < 2) {
      setErrorMessage('Code must be at least 2 characters.');
      return;
    }
    setIsCreating(true);
    try {
      await createDepartment({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        category: (category || null) as SupportRequestCategory | null,
        location: location.trim() || undefined,
        leadName: leadName.trim() || undefined,
        description: description.trim() || undefined,
        capacityPercent: Number(capacityPercent) || 0,
        isActive: true,
      });
      setSuccessMessage('Department created.');
      setName('');
      setCode('');
      setCategory('');
      setLocation('');
      setLeadName('');
      setDescription('');
      setCapacityPercent('0');
      setShowCreateForm(false);
      await invalidate();
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to create this department.');
    } finally {
      setIsCreating(false);
    }
  };

  const summary = departmentsQuery.data?.summary;
  const allDepartments = departmentsQuery.data?.departments ?? [];
  const filteredDepartments = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return allDepartments;
    return allDepartments.filter(
      (dept) =>
        dept.name.toLowerCase().includes(term) ||
        dept.code.toLowerCase().includes(term) ||
        (dept.leadName ?? '').toLowerCase().includes(term) ||
        (dept.location ?? '').toLowerCase().includes(term),
    );
  }, [allDepartments, search]);
  const isCreateOpen = showCreateForm || (allDepartments.length === 0 && !departmentsQuery.isLoading);

  return (
    <DashboardLayout
      title="Departments & capacity"
      subtitle="University departments, linked students and staff, and live capacity"
      primaryActionLabel="Referral oversight"
      primaryActionTo="/dashboard/admin/referrals"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/admin"
    >
      <div className="space-y-5">
        <FormError message={errorMessage} />
        <FormSuccess message={successMessage} />

        {summary && (
          <KpiGrid
            stats={[
              {
                label: 'Departments',
                value: String(summary.totalDepartments),
                caption: `${summary.activeDepartments} active`,
                tone: 'olive',
                icon: <Building2 className="h-4 w-4" />,
              },
              {
                label: 'Assigned students',
                value: String(summary.assignedStudents),
                caption: 'Linked to a department',
                tone: 'olive',
              },
              {
                label: 'Unlinked students',
                value: String(summary.unassignedStudents),
                caption: 'No department linked yet',
                tone: 'ink',
              },
              {
                label: 'Linked support staff',
                value: String(summary.linkedSupportStaff),
                caption: 'Staff with a department',
                tone: 'olive',
              },
            ]}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-full max-w-md flex-1">
            <Input
              type="search"
              placeholder="Search departments by name, code, lead, or location…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search departments"
            />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void departmentsQuery.refetch()}
              disabled={departmentsQuery.isFetching}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${departmentsQuery.isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            {allDepartments.length > 0 && (
              <Button size="sm" onClick={() => setShowCreateForm((prev) => !prev)}>
                <Plus className="h-3.5 w-3.5" />
                {showCreateForm ? 'Hide form' : 'Add department'}
              </Button>
            )}
          </div>
        </div>

        {isCreateOpen && (
          <Card>
            <CardHeader>
              <CardTitle>Add a department</CardTitle>
              <CardDescription>
                Students link automatically when their profile department matches this name.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-1">
            <form onSubmit={onCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="dept-name">Department name</FieldLabel>
                  <Input
                    id="dept-name"
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="dept-code">Code</FieldLabel>
                  <Input
                    id="dept-code"
                    type="text"
                    placeholder="e.g. CS"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="dept-category">Support category</FieldLabel>
                  <Select
                    id="dept-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    <option value="">None — general department</option>
                    {SUPPORT_REQUEST_CATEGORIES.map((value) => (
                      <option key={value} value={value}>
                        {CATEGORY_LABELS[value]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="dept-location">Location (optional)</FieldLabel>
                  <Input
                    id="dept-location"
                    type="text"
                    placeholder="e.g. Teaching Block B"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="dept-lead">Department lead (optional)</FieldLabel>
                  <Input
                    id="dept-lead"
                    type="text"
                    placeholder="e.g. Dr A. Smith"
                    value={leadName}
                    onChange={(event) => setLeadName(event.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                <div>
                  <FieldLabel htmlFor="dept-capacity">Capacity utilisation %</FieldLabel>
                  <Input
                    id="dept-capacity"
                    type="number"
                    min={0}
                    max={100}
                    value={capacityPercent}
                    onChange={(event) => setCapacityPercent(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="dept-description">Description (optional)</FieldLabel>
                  <Textarea
                    id="dept-description"
                    rows={2}
                    placeholder="What this department covers…"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" disabled={isCreating}>
                <Plus className="h-3.5 w-3.5" />
                {isCreating ? 'Creating…' : 'Create department'}
              </Button>
            </form>
          </CardContent>
        </Card>
        )}

        {departmentsQuery.isLoading ? (
          <LoadingState label="Loading departments…" />
        ) : departmentsQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load departments. Please try again." />
            <Button variant="outline" size="sm" onClick={() => departmentsQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : filteredDepartments.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <Building2 className="mx-auto h-5 w-5 text-ink-400" />
              <p className="mt-3 text-sm font-medium text-ink-900">
                {allDepartments.length === 0 ? 'No departments yet' : 'No departments match your search'}
              </p>
              <p className="mt-1 text-xs text-ink-500">
                {allDepartments.length === 0
                  ? 'Create your first department above — students will link automatically by name.'
                  : 'Try a different keyword or clear the search filter.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {filteredDepartments.map((department) => (
              <Card
                key={department.id}
                className={cn(
                  editingId === department.id && 'lg:col-span-2',
                  !department.isActive && 'opacity-70',
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-olive-100 text-olive-700">
                        <Building2 className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{department.name}</CardTitle>
                        <CardDescription>
                          {department.code}
                          {department.category ? ` · ${CATEGORY_LABELS[department.category]}` : ''}
                          {department.location ? ` · ${department.location}` : ''}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant={department.isActive ? 'olive' : 'sand'} className="shrink-0">
                      {department.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  {department.description && (
                    <p className="text-xs leading-relaxed text-ink-500">{department.description}</p>
                  )}
                  {department.leadName && (
                    <p className="text-[11px] text-ink-400">Lead: {department.leadName}</p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4 pt-1">
                  <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                    {[
                      { label: 'Students', value: department.stats.students },
                      { label: 'Support staff', value: department.stats.supportStaff },
                      { label: 'Open referrals', value: department.stats.openReferrals },
                      { label: 'Appointments', value: department.stats.scheduledAppointments },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-lg bg-row px-2 py-2.5">
                        <p className="text-base font-semibold tabular-nums text-ink-900">{stat.value}</p>
                        <p className="mt-0.5 text-[10px] leading-tight text-ink-500">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  <CapacityBar percent={department.capacityPercent} />

                  {editingId === department.id ? (
                    <DepartmentEditForm
                      department={department}
                      onCancel={() => setEditingId(null)}
                      onSaved={async (updatedName) => {
                        setEditingId(null);
                        setErrorMessage(null);
                        setSuccessMessage(`${updatedName} updated.`);
                        await invalidate();
                      }}
                      onError={(message) => {
                        setSuccessMessage(null);
                        setErrorMessage(message);
                      }}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingId(department.id)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={toggleActiveMutation.isPending}
                        onClick={() => toggleActiveMutation.mutate(department)}
                      >
                        {department.isActive ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function DepartmentEditForm({
  department,
  onCancel,
  onSaved,
  onError,
}: {
  department: AdminDepartment;
  onCancel: () => void;
  onSaved: (updatedName: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(department.name);
  const [code, setCode] = useState(department.code);
  const [category, setCategory] = useState(department.category ?? '');
  const [location, setLocation] = useState(department.location ?? '');
  const [leadName, setLeadName] = useState(department.leadName ?? '');
  const [capacityPercent, setCapacityPercent] = useState(String(department.capacityPercent));
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await updateDepartment(department.id, {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        category: category ? (category as SupportRequestCategory) : null,
        location: location.trim() || null,
        leadName: leadName.trim() || null,
        capacityPercent: Number(capacityPercent) || 0,
      });
      await onSaved(name.trim() || department.name);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Unable to save this department.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg bg-row px-4 py-3.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor={`edit-dept-name-${department.id}`}>Name</FieldLabel>
          <Input
            id={`edit-dept-name-${department.id}`}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`edit-dept-code-${department.id}`}>Code</FieldLabel>
          <Input
            id={`edit-dept-code-${department.id}`}
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <FieldLabel htmlFor={`edit-dept-category-${department.id}`}>Category</FieldLabel>
          <Select
            id={`edit-dept-category-${department.id}`}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">None</option>
            {SUPPORT_REQUEST_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor={`edit-dept-location-${department.id}`}>Location</FieldLabel>
          <Input
            id={`edit-dept-location-${department.id}`}
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`edit-dept-capacity-${department.id}`}>Capacity %</FieldLabel>
          <Input
            id={`edit-dept-capacity-${department.id}`}
            type="number"
            min={0}
            max={100}
            value={capacityPercent}
            onChange={(event) => setCapacityPercent(event.target.value)}
          />
        </div>
      </div>
      <div>
        <FieldLabel htmlFor={`edit-dept-lead-${department.id}`}>Lead</FieldLabel>
        <Input
          id={`edit-dept-lead-${department.id}`}
          type="text"
          value={leadName}
          onChange={(event) => setLeadName(event.target.value)}
        />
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
