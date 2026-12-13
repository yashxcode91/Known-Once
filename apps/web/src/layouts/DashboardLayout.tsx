import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  ClipboardList,
  Compass,
  FolderKanban,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareHeart,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ROLE_LABELS, ROLES, type Role } from '@student-wellbeing/shared';
import { BrandMark } from '@/components/BrandMark';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const StudentSupportChatbot = lazy(() =>
  import('@/components/student/StudentSupportChatbot').then((m) => ({
    default: m.StudentSupportChatbot,
  })),
);

interface DashboardLayoutProps {
  title: string;
  subtitle: string;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  primaryActionTo?: string;
  secondaryActionTo?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  children: ReactNode;
}

function getWorkspaceLabel(role: Role): string {
  switch (role) {
    case ROLES.ADMIN:
      return 'UNIVERSITY ADMIN';
    case ROLES.SUPPORT_STAFF:
      return 'SUPPORT STAFF';
    case ROLES.STUDENT:
    default:
      return 'STUDENT PORTAL';
  }
}

export function DashboardLayout({
  title,
  subtitle,
  primaryActionLabel = 'Phase 1 foundation',
  secondaryActionLabel = 'Profile & session',
  primaryActionTo,
  secondaryActionTo,
  onPrimaryAction,
  onSecondaryAction,
  children,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  const safeAvatarUrl =
    user?.avatarUrl && /^https?:\/\//i.test(user.avatarUrl) && !avatarFailed
      ? user.avatarUrl
      : null;

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'WB';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const staffWorkspaceItems: Array<{
    label: string;
    to: string;
    icon: typeof LayoutGrid;
    active?: boolean;
    upcoming?: boolean;
    section?: string;
  }> = [
    { label: 'Overview', to: '/dashboard/staff', icon: LayoutGrid, active: location.pathname === '/dashboard/staff' },
    { label: 'Service queue', to: '/dashboard/staff/queue', icon: ClipboardList, active: location.pathname.startsWith('/dashboard/staff/queue') },
    { label: 'Appointments', to: '/dashboard/staff/appointments', icon: Calendar, active: location.pathname.startsWith('/dashboard/staff/appointments') },
    { label: 'Department collaboration', to: '/dashboard/staff/collaboration', icon: Users, active: location.pathname.startsWith('/dashboard/staff/collaboration') },
    { label: 'Student directory', to: '/dashboard/staff/students', icon: Activity, active: location.pathname.startsWith('/dashboard/staff/students') },
  ];

  const roleNavItems: Array<{
    label: string;
    to: string;
    icon: typeof LayoutGrid;
    active?: boolean;
    upcoming?: boolean;
    section?: string;
  }> =
    user?.role === ROLES.ADMIN
      ? [
          { label: 'Overview', to: '/dashboard/admin', icon: LayoutGrid, active: location.pathname === '/dashboard/admin' },
          { label: 'Departments & capacity', to: '/dashboard/admin/departments', icon: FolderKanban, active: location.pathname.startsWith('/dashboard/admin/departments') },
          { label: 'Referral oversight', to: '/dashboard/admin/referrals', icon: ClipboardList, active: location.pathname.startsWith('/dashboard/admin/referrals') },
          { label: 'Governance & access', to: '/dashboard/admin/governance', icon: ShieldCheck, active: location.pathname.startsWith('/dashboard/admin/governance') },
          { label: 'Outcomes & reports', to: '/dashboard/admin/outcomes', icon: BarChart3, active: location.pathname.startsWith('/dashboard/admin/outcomes') },
          { label: 'Service configuration', to: '/dashboard/admin/configuration', icon: Settings, active: location.pathname.startsWith('/dashboard/admin/configuration') },
          { label: 'Support Staff View', to: '/dashboard/staff', icon: UserCheck, active: location.pathname === '/dashboard/staff', section: 'SWITCH WORKSPACE' },
          ...(location.pathname.startsWith('/dashboard/staff') ? staffWorkspaceItems.slice(1) : []),
          { label: 'Student View', to: '/dashboard/student', icon: Compass, active: location.pathname.startsWith('/dashboard/student') },
        ]
      : user?.role === ROLES.SUPPORT_STAFF
        ? staffWorkspaceItems
        : [
            { label: 'Overview', to: '/dashboard/student', icon: LayoutGrid, active: location.pathname === '/dashboard/student' },
            { label: 'Support requests', to: '/dashboard/student/requests', icon: MessageSquareHeart, active: location.pathname.startsWith('/dashboard/student/requests') },
            { label: 'Appointments', to: '/dashboard/student/appointments', icon: Calendar, active: location.pathname.startsWith('/dashboard/student/appointments') },
            { label: 'Support directory', to: '/dashboard/student/directory', icon: BookOpen, active: location.pathname.startsWith('/dashboard/student/directory') },
            { label: 'Guidance & resources', to: '/dashboard/student/resources', icon: Compass, active: location.pathname.startsWith('/dashboard/student/resources') },
            { label: 'My profile', to: '/dashboard/student/profile', icon: UserCheck, active: location.pathname.startsWith('/dashboard/student/profile') },
          ];

  return (
    <div className="flex min-h-screen overflow-x-clip bg-canvas text-ink-900">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink-900/20 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col border-r border-hairline bg-surface transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandMark />
          </Link>
          <button
            type="button"
            className="rounded-md p-1.5 text-ink-500 hover:bg-row lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3">
          <p className="px-3 pb-2.5 text-[11px] font-medium uppercase tracking-wider text-ink-400">
            {user ? getWorkspaceLabel(user.role) : 'WORKSPACE'}
          </p>
          <div className="space-y-0.5">
            {roleNavItems.map((item) => {
              const Icon = item.icon;
              if (item.upcoming) {
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] text-ink-500/80"
                    title="Reserved for Phase 2 Track 03 / Track 04 module"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0 text-ink-400" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 rounded bg-row px-1.5 py-0.5 text-[10px] font-medium text-ink-400">
                      Soon
                    </span>
                  </div>
                );
              }

              return (
                <div key={item.label}>
                  {item.section && (
                    <p className="mt-4 border-t border-hairline px-3 pt-3 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-ink-400">
                      {item.section}
                    </p>
                  )}
                  <Link
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                      item.active
                        ? 'bg-olive-100 text-olive-800'
                        : 'text-ink-700 hover:bg-row hover:text-ink-900',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-hairline p-3.5">
          <div className="mb-2.5 flex items-center gap-2.5 rounded-lg bg-row/80 p-3">
            {safeAvatarUrl ? (
              <img
                src={safeAvatarUrl}
                alt={`${user?.fullName ?? 'User'} avatar`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-8 w-8 rounded-full object-cover ring-1 ring-hairline shrink-0"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-olive-100 text-[11px] font-semibold text-olive-800">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink-900">{user?.fullName}</p>
              <p className="truncate text-[11px] text-ink-500">{user?.email}</p>
              {user && (
                <Badge variant="olive" className="mt-1.5 text-[10px]">
                  {ROLE_LABELS[user.role]}
                </Badge>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-ink-700"
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Canvas */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="px-4 pt-5 pb-2 sm:px-6 lg:px-8 lg:pt-7">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <button
                type="button"
                className="mt-0.5 shrink-0 rounded-lg border border-hairline bg-white p-2 text-ink-700 hover:bg-row lg:hidden"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-ink-900 sm:text-[26px]">
                  {title}
                </h1>
                <p className="mt-1 text-xs text-ink-500">{subtitle}</p>
              </div>
            </div>

            {(primaryActionTo || onPrimaryAction || secondaryActionTo || onSecondaryAction) && (
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                {(primaryActionTo || onPrimaryAction) && (
                  <Button
                    size="sm"
                    onClick={() => (onPrimaryAction ? onPrimaryAction() : primaryActionTo && navigate(primaryActionTo))}
                  >
                    {primaryActionLabel}
                  </Button>
                )}
                {(secondaryActionTo || onSecondaryAction) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      onSecondaryAction ? onSecondaryAction() : secondaryActionTo && navigate(secondaryActionTo)
                    }
                  >
                    {secondaryActionLabel}
                  </Button>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8">{children}</main>
      </div>

      {location.pathname.startsWith('/dashboard/student') && (
        <Suspense fallback={null}>
          <StudentSupportChatbot />
        </Suspense>
      )}
    </div>
  );
}
