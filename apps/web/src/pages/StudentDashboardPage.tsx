import {
  AttentionListCard,
  CapacityPressureCard,
  KpiGrid,
} from '@/components/dashboard/OverviewWidgets';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';

export function StudentDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName ?? 'Student'}`}
      subtitle="Personal wellbeing overview · Phase 1 foundation · Synthetic preview data"
      primaryActionLabel="Explore support"
      secondaryActionLabel="My profile"
    >
      <div className="space-y-5">
        <KpiGrid
          stats={[
            {
              label: 'Active support circles',
              value: '1',
              caption: 'Connected university services',
              tone: 'olive',
            },
            {
              label: 'Open help requests',
              value: '0',
              caption: 'Phase 2 track placeholder',
              tone: 'ink',
            },
            {
              label: 'Upcoming appointments',
              value: '2',
              caption: 'Synthetic schedule preview',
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
            <AttentionListCard
              title="Recommended next steps"
              rows={[
                {
                  title: 'Complete your student wellbeing profile',
                  subtitle: 'Department and year-of-study fields ready in StudentProfile',
                  actionLabel: 'Soon',
                },
                {
                  title: 'Browse university support directory',
                  subtitle: 'Counselling, academic mentoring, and financial support services',
                  actionLabel: 'Preview',
                },
                {
                  title: 'Request coordinated guidance',
                  subtitle: 'Placeholder for Track 03 case workflows or Track 04 self-service',
                  actionLabel: 'Preview',
                },
              ]}
            />
          </div>

          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Your account</CardTitle>
                <CardDescription>Verified student identity</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-hairline">
                  <span className="text-ink-500">Full name</span>
                  <span className="font-medium text-ink-900">{user?.fullName}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-hairline">
                  <span className="text-ink-500">Email</span>
                  <span className="font-medium text-ink-900">{user?.email}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-hairline">
                  <span className="text-ink-500">Username</span>
                  <span className="font-medium text-ink-900">{user?.username ?? 'Not set'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-ink-500">Status</span>
                  <Badge variant="olive">{user?.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
              </CardContent>
            </Card>

            <CapacityPressureCard
              title="Service availability preview"
              items={[
                { label: 'Peer guidance', percent: 35, tone: 'olive' },
                { label: 'Counselling desk', percent: 92, tone: 'terracotta' },
              ]}
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
