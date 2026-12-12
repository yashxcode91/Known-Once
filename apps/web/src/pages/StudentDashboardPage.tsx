import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  APPOINTMENT_MODE_LABELS,
  CATEGORY_LABELS,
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
                },
                {
                  label: 'Open help requests',
                  value: String(overview?.counts.openHelpRequests ?? 0),
                  caption: 'Track them in Support requests',
                  tone: 'ink',
                },
                {
                  label: 'Upcoming appointments',
                  value: String(overview?.counts.upcomingAppointments ?? 0),
                  caption: 'Booked with university services',
                  tone: 'olive',
                },
                {
                  label: 'Account security',
                  value: 'Verified',
                  caption: 'HTTP-only cookie & CSRF active',
                  tone: 'olive',
                },
              ]}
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
                    <div className="flex items-center justify-between border-b border-hairline py-1.5">
                      <span className="text-ink-500">Full name</span>
                      <span className="font-medium text-ink-900">{user?.fullName}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-hairline py-1.5">
                      <span className="text-ink-500">Email</span>
                      <span className="font-medium text-ink-900">{user?.email}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-hairline py-1.5">
                      <span className="text-ink-500">Username</span>
                      <span className="font-medium text-ink-900">{user?.username ?? 'Not set'}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-hairline py-1.5">
                      <span className="text-ink-500">Department</span>
                      <span className="font-medium text-ink-900">{profile.department ?? 'Not set'}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-hairline py-1.5">
                      <span className="text-ink-500">Year of study</span>
                      <span className="font-medium text-ink-900">
                        {profile.yearOfStudy ? `Year ${profile.yearOfStudy}` : 'Not set'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-ink-500">Status</span>
                      <Badge variant="olive">{user?.isActive ? 'Active' : 'Inactive'}</Badge>
                    </div>
                  </CardContent>
                </Card>

                <CapacityPressureCard title="Service availability preview" items={capacityItems} />
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle>Upcoming appointments</CardTitle>
                      <CardDescription>Your next booked university service appointments</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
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
                      <div key={appointment.id} className="rounded-lg bg-row px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-ink-900">{appointment.serviceName}</p>
                          <Badge variant="olive">{APPOINTMENT_MODE_LABELS[appointment.mode]}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-ink-500">
                          {formatAppointmentDateTime(appointment.scheduledAt)}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle>Recent support requests</CardTitle>
                      <CardDescription>Your latest requests and their status</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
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
