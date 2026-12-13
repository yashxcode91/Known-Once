import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Compass,
  MessageSquareHeart,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  APPOINTMENT_MODE_LABELS,
  CATEGORY_LABELS,
  GUIDANCE_RESOURCES,
  REQUEST_STATUS_LABELS,
  SUPPORT_SERVICES,
} from '@student-wellbeing/shared';
import {
  AttentionListCard,
  CapacityPressureCard,
  KpiGrid,
} from '@/components/dashboard/OverviewWidgets';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  AppointmentDateBlock,
  FormError,
  LoadingState,
  formatAppointmentDateTime,
  formatRequestDate,
} from '@/components/student/StudentFormControls';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchStudentPortalOverview } from '@/services/student.service';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const overviewQuery = useQuery({
    queryKey: ['student-portal-overview'],
    queryFn: fetchStudentPortalOverview,
  });

  const overview = overviewQuery.data;
  const profile = overview?.profile ?? {
    department: user?.studentProfile?.department ?? null,
    yearOfStudy: user?.studentProfile?.yearOfStudy ?? null,
    studentIdentifier: user?.studentProfile?.studentIdentifier ?? null,
    completed: Boolean(
      user?.studentProfile?.department &&
        user?.studentProfile?.yearOfStudy &&
        user?.studentProfile?.studentIdentifier,
    ),
  };

  const peerGuidance = (overview?.services ?? SUPPORT_SERVICES).find(
    (service) => service.id === 'peer-guidance',
  );
  const counsellingDesk = (overview?.services ?? SUPPORT_SERVICES).find(
    (service) => service.id === 'counselling-desk',
  );

  const capacityItems = [
    {
      label: peerGuidance?.name ?? 'Peer guidance',
      percent: peerGuidance?.capacityPercent ?? 35,
      tone: 'olive' as const,
    },
    {
      label: counsellingDesk?.name ?? 'Counselling desk',
      percent: counsellingDesk?.capacityPercent ?? 92,
      tone: 'terracotta' as const,
    },
  ];

  const nextSteps = profile.completed
    ? [
        {
          title: 'Your student wellbeing profile is complete',
          subtitle: `${profile.department} · Year ${profile.yearOfStudy}`,
          actionLabel: 'Review',
          onAction: () => navigate('/dashboard/student/profile'),
        },
        {
          title: 'Browse university support directory',
          subtitle: 'Counselling, academic mentoring, and financial support services',
          actionLabel: 'Open',
          onAction: () => navigate('/dashboard/student/directory'),
        },
        {
          title: 'Request coordinated guidance',
          subtitle: 'Ask a university service for joined-up help with tracking',
          actionLabel: 'Open',
          onAction: () => navigate('/dashboard/student/requests'),
        },
      ]
    : [
        {
          title: 'Complete your student wellbeing profile',
          subtitle: 'Department and year-of-study fields ready in StudentProfile',
          actionLabel: 'Complete',
          onAction: () => navigate('/dashboard/student/profile'),
        },
        {
          title: 'Browse university support directory',
          subtitle: 'Counselling, academic mentoring, and financial support services',
          actionLabel: 'Open',
          onAction: () => navigate('/dashboard/student/directory'),
        },
        {
          title: 'Request coordinated guidance',
          subtitle: 'Ask a university service for joined-up help with tracking',
          actionLabel: 'Open',
          onAction: () => navigate('/dashboard/student/requests'),
        },
      ];

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName ?? 'Student'}`}
      subtitle="Personal wellbeing overview · Student portal · Live data"
      primaryActionLabel="Explore support"
      primaryActionTo="/dashboard/student/directory"
      secondaryActionLabel="My profile"
      secondaryActionTo="/dashboard/student/profile"
    >
      <div className="space-y-5">
        {overviewQuery.isLoading ? (
          <LoadingState label="Loading your wellbeing overview…" />
        ) : overviewQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load your student portal overview. Please try again." />
            <Button variant="outline" size="sm" onClick={() => overviewQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <KpiGrid
              stats={[
                {
                  label: 'Active support circles',
                  value: String(overview?.counts.activeSupportCircles ?? 0),
                  caption: 'Connected university services',
                  tone: 'olive',
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  label: 'Open help requests',
                  value: String(overview?.counts.openHelpRequests ?? 0),
                  caption: 'Track them in Support requests',
                  tone: 'ink',
                  icon: <MessageSquareHeart className="h-4 w-4" />,
                },
                {
                  label: 'Upcoming appointments',
                  value: String(overview?.counts.upcomingAppointments ?? 0),
                  caption: 'Booked with university services',
                  tone: 'olive',
                  icon: <CalendarDays className="h-4 w-4" />,
                },
                {
                  label: 'Account security',
                  value: 'Verified',
                  caption: 'HTTP-only cookie & CSRF active',
                  tone: 'olive',
                  icon: <ShieldCheck className="h-4 w-4" />,
                },
              ]}
            />

            <StudentHomeHub
              openHelpRequests={overview?.counts.openHelpRequests ?? 0}
              upcomingAppointments={overview?.counts.upcomingAppointments ?? 0}
              serviceCount={(overview?.services ?? SUPPORT_SERVICES).length}
              profileCompleted={profile.completed}
              onExploreSupport={() => navigate('/dashboard/student/directory')}
              onBookAppointment={() => navigate('/dashboard/student/appointments')}
            />

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <AttentionListCard title="Recommended next steps" rows={nextSteps} />
              </div>

              <div className="space-y-5">
                <Card>
                  <CardHeader>
                    <CardTitle>Your account</CardTitle>
                    <CardDescription>Verified student identity</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                      <span className="shrink-0 text-ink-500">Full name</span>
                      <span className="min-w-0 truncate text-right font-medium text-ink-900" title={user?.fullName}>
                        {user?.fullName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                      <span className="shrink-0 text-ink-500">Email</span>
                      <span className="min-w-0 truncate text-right font-medium text-ink-900" title={user?.email}>
                        {user?.email}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                      <span className="shrink-0 text-ink-500">Username</span>
                      <span className="min-w-0 truncate text-right font-medium text-ink-900">
                        {user?.username ?? 'Not set'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                      <span className="shrink-0 text-ink-500">Department</span>
                      <span className="min-w-0 truncate text-right font-medium text-ink-900">
                        {profile.department ?? 'Not set'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                      <span className="shrink-0 text-ink-500">Year of study</span>
                      <span className="min-w-0 truncate text-right font-medium text-ink-900">
                        {profile.yearOfStudy ? `Year ${profile.yearOfStudy}` : 'Not set'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                      <span className="shrink-0 text-ink-500">Status</span>
                      <Badge variant="olive">{user?.isActive ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <ProfileProgress profile={profile} />
                  </CardContent>
                </Card>

                <CapacityPressureCard title="Service availability preview" items={capacityItems} />
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <CardTitle>Upcoming appointments</CardTitle>
                      <CardDescription>Your next booked university service appointments</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => navigate('/dashboard/student/appointments')}
                    >
                      View all
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-1">
                  {(overview?.upcomingAppointments ?? []).length === 0 ? (
                    <div className="rounded-lg bg-row px-4 py-5 text-center">
                      <p className="text-sm font-medium text-ink-900">No upcoming appointments</p>
                      <p className="mt-1 text-xs text-ink-500">
                        Book a check-in with a university support service.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => navigate('/dashboard/student/appointments')}
                      >
                        Book appointment
                      </Button>
                    </div>
                  ) : (
                    overview!.upcomingAppointments.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center gap-3.5 rounded-lg bg-row px-4 py-3 transition-colors hover:bg-olive-50"
                      >
                        <AppointmentDateBlock iso={appointment.scheduledAt} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-ink-900">{appointment.serviceName}</p>
                            <Badge variant="olive">{APPOINTMENT_MODE_LABELS[appointment.mode]}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-ink-500">
                            {formatAppointmentDateTime(appointment.scheduledAt)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <CardTitle>Recent support requests</CardTitle>
                      <CardDescription>Your latest requests and their status</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => navigate('/dashboard/student/requests')}
                    >
                      View all
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-1">
                  {(overview?.recentRequests ?? []).length === 0 ? (
                    <div className="rounded-lg bg-row px-4 py-5 text-center">
                      <p className="text-sm font-medium text-ink-900">No support requests yet</p>
                      <p className="mt-1 text-xs text-ink-500">
                        Request coordinated guidance when you need a connected service.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => navigate('/dashboard/student/requests')}
                      >
                        New support request
                      </Button>
                    </div>
                  ) : (
                    overview!.recentRequests.map((request) => (
                      <div key={request.id} className="rounded-lg bg-row px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="max-w-[70%] truncate text-sm font-medium text-ink-900">
                            {request.title}
                          </p>
                          <Badge
                            variant={
                              request.status === 'CANCELLED'
                                ? 'terracotta'
                                : request.status === 'IN_REVIEW'
                                  ? 'sand'
                                  : 'olive'
                            }
                          >
                            {REQUEST_STATUS_LABELS[request.status]}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-ink-500">
                          {CATEGORY_LABELS[request.category]} · {formatRequestDate(request.createdAt)}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

interface StudentHomeHubProps {
  openHelpRequests: number;
  upcomingAppointments: number;
  serviceCount: number;
  profileCompleted: boolean;
  onExploreSupport: () => void;
  onBookAppointment: () => void;
}

function StudentHomeHub({
  openHelpRequests,
  upcomingAppointments,
  serviceCount,
  profileCompleted,
  onExploreSupport,
  onBookAppointment,
}: StudentHomeHubProps) {
  const summary =
    openHelpRequests > 0 || upcomingAppointments > 0
      ? `You have ${openHelpRequests} open help ${openHelpRequests === 1 ? 'request' : 'requests'} and ${upcomingAppointments} upcoming ${upcomingAppointments === 1 ? 'appointment' : 'appointments'}.`
      : profileCompleted
        ? 'Explore university services, book appointments, and track your support requests in one place.'
        : 'Complete your profile so university services can tailor support to you.';

  const tiles = [
    {
      label: 'Support requests',
      caption: `${openHelpRequests} open`,
      to: '/dashboard/student/requests',
      icon: <MessageSquareHeart className="h-4 w-4" />,
    },
    {
      label: 'Appointments',
      caption: `${upcomingAppointments} upcoming`,
      to: '/dashboard/student/appointments',
      icon: <CalendarDays className="h-4 w-4" />,
    },
    {
      label: 'Support directory',
      caption: `${serviceCount} services`,
      to: '/dashboard/student/directory',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      label: 'Guidance & resources',
      caption: `${GUIDANCE_RESOURCES.length} guides`,
      to: '/dashboard/student/resources',
      icon: <Compass className="h-4 w-4" />,
    },
  ];

  return (
    <section className="overflow-hidden rounded-xl bg-gradient-to-br from-olive-800 via-olive-700 to-olive-600 text-white shadow-sm">
      <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-100/90">
            Student home
          </p>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight">{summary}</h2>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Button
            size="sm"
            className="bg-white text-olive-800 hover:bg-olive-50"
            onClick={onExploreSupport}
          >
            Explore support
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={onBookAppointment}
          >
            Book appointment
          </Button>
        </div>
      </div>
      <div className="grid gap-2 border-t border-white/15 p-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            to={tile.to}
            className="group flex items-center gap-3 rounded-lg bg-white/10 px-3.5 py-3 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
              {tile.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{tile.label}</span>
              <span className="block text-[11px] text-olive-100/80">{tile.caption}</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function ProfileProgress({
  profile,
}: {
  profile: { department: string | null; yearOfStudy: number | null; studentIdentifier: string | null };
}) {
  const filled = [profile.department, profile.yearOfStudy, profile.studentIdentifier].filter(
    Boolean,
  ).length;
  const percent = Math.round((filled / 3) * 100);
  const navigate = useNavigate();

  return (
    <div className="pt-1">
      <div className="flex items-center justify-between">
        <span className="text-ink-500">Profile completion</span>
        <span className="font-medium tabular-nums text-ink-700">{percent}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-row">
        <div
          className="h-full rounded-full bg-olive-500 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      {percent < 100 ? (
        <button
          type="button"
          className="mt-2 font-medium text-olive-700 hover:underline"
          onClick={() => navigate('/dashboard/student/profile')}
        >
          Complete your profile
        </button>
      ) : (
        <p className="mt-2 text-[11px] text-ink-400">All profile details provided</p>
      )}
    </div>
  );
}
