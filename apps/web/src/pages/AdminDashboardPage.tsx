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

export function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title="University support overview"
      subtitle="University-wide · Phase 1 foundation · Synthetic preview data"
      primaryActionLabel="Institutional intelligence"
      secondaryActionLabel="Last 6 weeks"
    >
      <div className="space-y-5">
        <KpiGrid
          stats={[
            {
              label: 'Active support circles',
              value: '248',
              caption: 'University-wide',
              tone: 'olive',
            },
            {
              label: 'Overdue referrals',
              value: '18',
              caption: 'Acceptance deadline missed',
              tone: 'terracotta',
            },
            {
              label: 'Unassigned circles',
              value: '7',
              caption: 'Require named lead',
              tone: 'terracotta',
            },
            {
              label: 'Median first appointment',
              value: '21 days',
              caption: 'Counselling · scenario target',
              tone: 'olive',
            },
          ]}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          <ShareBreakdownCard
            title="Referral demand · share by week"
            subtitle="318 referrals across 6 weeks · preview data"
            slices={[
              { label: 'Week 1', value: 42, percent: '13.2%', color: '#4F6340' },
              { label: 'Week 2', value: 48, percent: '15.1%', color: '#C49645' },
              { label: 'Week 3', value: 52, percent: '16.4%', color: '#B85D52' },
              { label: 'Week 4', value: 57, percent: '17.9%', color: '#8F9B82' },
              { label: 'Week 5', value: 60, percent: '18.9%', color: '#5F757E' },
              { label: 'Week 6', value: 59, percent: '18.6%', color: '#A5B29E' },
            ]}
          />

          <CapacityPressureCard
            title="Capacity pressure"
            items={[
              { label: 'Counselling', percent: 96, tone: 'terracotta' },
              { label: 'Hardship & finance', percent: 88, tone: 'olive' },
              { label: 'Academic support', percent: 72, tone: 'olive' },
              { label: 'Disability & access', percent: 65, tone: 'olive' },
            ]}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AttentionListCard
              title="Needs attention"
              rows={[
                {
                  title: '18 overdue referrals',
                  subtitle: 'Review missed acceptance deadlines',
                  actionLabel: 'Review',
                },
                {
                  title: '7 unassigned support circles',
                  subtitle: 'Assign accountable lead workers',
                  actionLabel: 'Review',
                },
                {
                  title: '3 held communications',
                  subtitle: 'Review conflicts before release',
                  actionLabel: 'Review',
                },
                {
                  title: 'Counselling capacity at 96%',
                  subtitle: 'Review staffing and waiting list',
                  actionLabel: 'Review',
                },
              ]}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Authenticated administrator</CardTitle>
              <CardDescription>Verified server-side RBAC session</CardDescription>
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
                <span className="text-ink-500">Track status</span>
                <Badge variant="sand">Phase 1 Ready</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
