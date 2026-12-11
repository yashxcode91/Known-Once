import {
  AttentionListCard,
  CapacityPressureCard,
  KpiGrid,
  ShareBreakdownCard,
} from '@/components/dashboard/OverviewWidgets';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';

export function StaffDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title="Support team workspace"
      subtitle="Shared case coordination · Phase 1 foundation · Synthetic preview data"
      primaryActionLabel="Team triage"
      secondaryActionLabel="This week"
    >
      <div className="space-y-5">
        <KpiGrid
          stats={[
            {
              label: 'Assigned support circles',
              value: '34',
              caption: 'Active across your team',
              tone: 'olive',
            },
            {
              label: 'Pending handoffs',
              value: '5',
              caption: 'Awaiting department review',
              tone: 'terracotta',
            },
            {
              label: 'Same-week check-ins',
              value: '19',
              caption: 'Scheduled appointments',
              tone: 'olive',
            },
            {
              label: 'Median response time',
              value: '4.2 hrs',
              caption: 'First staff acknowledgement',
              tone: 'olive',
            },
          ]}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          <ShareBreakdownCard
            title="Active caseload · by support domain"
            subtitle="Placeholder distribution for Track 03 / Track 04 modules"
            slices={[
              { label: 'Mental wellbeing', value: 14, percent: '41.2%', color: '#4F6340' },
              { label: 'Academic mentoring', value: 9, percent: '26.5%', color: '#5F757E' },
              { label: 'Financial hardship', value: 6, percent: '17.6%', color: '#C49645' },
              { label: 'Accessibility', value: 5, percent: '14.7%', color: '#A5B29E' },
            ]}
          />

          <CapacityPressureCard
            title="Team workload balance"
            items={[
              { label: 'Initial triage queue', percent: 82, tone: 'olive' },
              { label: 'Counselling liaison', percent: 91, tone: 'terracotta' },
              { label: 'Academic adjustments', percent: 64, tone: 'olive' },
              { label: 'Follow-up notes', percent: 58, tone: 'olive' },
            ]}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AttentionListCard
              title="Staff action queue"
              rows={[
                {
                  title: '5 cross-team referrals awaiting acceptance',
                  subtitle: 'Review shared student context before assignment',
                  actionLabel: 'Review',
                },
                {
                  title: '2 upcoming check-ins without session notes',
                  subtitle: 'Prepare coordination brief prior to appointment',
                  actionLabel: 'Open',
                },
                {
                  title: 'Phase 2 module slot ready',
                  subtitle: 'Case timelines and staff collaboration plug in here',
                  actionLabel: 'Inspect',
                },
              ]}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Staff profile</CardTitle>
              <CardDescription>Verified support staff session</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-hairline">
                <span className="text-ink-500">Name</span>
                <span className="font-medium text-ink-900">{user?.fullName}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-hairline">
                <span className="text-ink-500">Email</span>
                <span className="font-medium text-ink-900">{user?.email}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-hairline">
                <span className="text-ink-500">Role policy</span>
                <Badge variant="olive">{user?.role}</Badge>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-ink-500">Account status</span>
                <Badge variant="sand">{user?.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
