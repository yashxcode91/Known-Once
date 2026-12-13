import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Users } from 'lucide-react';
import {
  ROLE_LABELS,
  ROLES,
  type AdminUserRow,
  type Role,
} from '@student-wellbeing/shared';
import { KpiGrid } from '@/components/dashboard/OverviewWidgets';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  FormError,
  FormSuccess,
  LoadingState,
  Select,
  formatRequestDate,
} from '@/components/student/StudentFormControls';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import { fetchAdminUsers, updateAdminUser } from '@/services/admin.service';

const ALL_ROLES: Role[] = [ROLES.STUDENT, ROLES.SUPPORT_STAFF, ROLES.ADMIN];

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AdminGovernancePage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAdminUsers,
  });

  const users = usersQuery.data?.users ?? [];
  const stats = usersQuery.data?.stats;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== 'ALL' && user.role !== roleFilter) return false;
      if (!term) return true;
      return (
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (user.username ?? '').toLowerCase().includes(term)
      );
    });
  }, [users, search, roleFilter]);

  const handleSaved = async (message: string) => {
    setErrorMessage(null);
    setSuccessMessage(message);
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  };

  const handleError = (message: string) => {
    setSuccessMessage(null);
    setErrorMessage(message);
  };

  return (
    <DashboardLayout
      title="Governance & access"
      subtitle="Accounts, roles, and access control for the whole platform"
      primaryActionLabel="Departments & capacity"
      primaryActionTo="/dashboard/admin/departments"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/admin"
    >
      <div className="space-y-5">
        <FormError message={errorMessage} />
        <FormSuccess message={successMessage} />

        {stats && (
          <KpiGrid
            stats={[
              {
                label: 'Total accounts',
                value: String(stats.totalUsers),
                caption: 'All registered users',
                tone: 'olive',
                icon: <Users className="h-4 w-4" />,
              },
              {
                label: 'Administrators',
                value: String(stats.administrators),
                caption: 'Full platform access',
                tone: 'ink',
                icon: <ShieldCheck className="h-4 w-4" />,
              },
              {
                label: 'Active accounts',
                value: String(stats.activeUsers),
                caption: `${stats.inactiveUsers} inactive`,
                tone: 'olive',
              },
              {
                label: 'Unverified emails',
                value: String(stats.unverifiedEmails),
                caption: 'Awaiting verification',
                tone: 'ink',
              },
            ]}
          />
        )}

        <Card>
          <CardContent className="grid gap-3 pt-5 sm:grid-cols-[1fr_240px]">
            <Input
              type="search"
              placeholder="Search by name, email, or username…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search users"
            />
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="ALL">All roles</option>
              {ALL_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </CardContent>
        </Card>

        {usersQuery.isLoading ? (
          <LoadingState label="Loading accounts…" />
        ) : usersQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load accounts. Please try again." />
            <Button variant="outline" size="sm" onClick={() => usersQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <Users className="mx-auto h-5 w-5 text-ink-400" />
              <p className="mt-3 text-sm font-medium text-ink-900">No accounts match</p>
              <p className="mt-1 text-xs text-ink-500">Try a different search or role filter.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Accounts</CardTitle>
              <CardDescription>
                {filtered.length} of {users.length} accounts · role changes apply on the user’s
                next request
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              {filtered.map((user) => (
                <GovernanceUserRow
                  key={user.id}
                  user={user}
                  isSelf={currentUser?.id === user.id}
                  onSaved={handleSaved}
                  onError={handleError}
                />
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

function GovernanceUserRow({
  user,
  isSelf,
  onSaved,
  onError,
}: {
  user: AdminUserRow;
  isSelf: boolean;
  onSaved: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [role, setRole] = useState<Role>(user.role);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setRole(user.role);
  }, [user.role]);

  const saveRoleMutation = useMutation({
    mutationFn: () => updateAdminUser(user.id, { role }),
    onSuccess: async () => {
      await onSaved(`${user.fullName}’s role is now ${ROLE_LABELS[role]}.`);
    },
    onError: (err) => {
      onError(err instanceof ApiError ? err.message : 'Unable to update this account.');
      setRole(user.role);
    },
    onSettled: () => setIsSaving(false),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: () => updateAdminUser(user.id, { isActive: !user.isActive }),
    onSuccess: async () => {
      await onSaved(
        user.isActive
          ? `${user.fullName} has been deactivated.`
          : `${user.fullName} has been reactivated.`,
      );
    },
    onError: (err) => {
      onError(err instanceof ApiError ? err.message : 'Unable to update this account.');
    },
  });

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-row px-4 py-3.5 transition-colors hover:bg-olive-50 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-100 text-[11px] font-semibold text-olive-800">
          {initials(user.fullName)}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium text-ink-900">{user.fullName}</p>
            {isSelf && <Badge variant="sand">You</Badge>}
            <Badge variant="olive">{ROLE_LABELS[user.role]}</Badge>
            <Badge variant={user.isActive ? 'olive' : 'terracotta'}>
              {user.isActive ? 'Active' : 'Inactive'}
            </Badge>
            {!user.emailVerified && <Badge variant="sand">Email unverified</Badge>}
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-500">
            {user.email}
            {user.username ? ` · @${user.username}` : ''}
            {user.departmentName ? ` · ${user.departmentName}` : ''}
            {` · joined ${formatRequestDate(user.createdAt)}`}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Select
          aria-label={`Role for ${user.fullName}`}
          wrapperClassName="w-full sm:w-44"
          value={role}
          disabled={isSelf}
          onChange={(event) => setRole(event.target.value as Role)}
        >
          {ALL_ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_LABELS[value]}
            </option>
          ))}
        </Select>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          disabled={isSelf || isSaving || role === user.role}
          onClick={() => {
            setIsSaving(true);
            saveRoleMutation.mutate();
          }}
        >
          {isSaving ? 'Saving…' : 'Save role'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0"
          disabled={isSelf || toggleActiveMutation.isPending}
          onClick={() => toggleActiveMutation.mutate()}
        >
          {user.isActive ? 'Deactivate' : 'Reactivate'}
        </Button>
      </div>
    </div>
  );
}
