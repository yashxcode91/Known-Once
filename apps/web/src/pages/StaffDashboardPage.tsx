import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  AttentionListCard,
  CapacityPressureCard,
  KpiGrid,
  ShareBreakdownCard,
} from '@/components/dashboard/OverviewWidgets';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';

interface StaffQueueItem {
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  urgent: boolean;
  summary: string;
  nextStep: string;
}

const INITIAL_QUEUE: StaffQueueItem[] = [
  {
    id: 'handoffs',
    title: '5 cross-team referrals awaiting acceptance',
    subtitle: 'Review shared student context before assignment',
    actionLabel: 'Review',
    urgent: true,
    summary: 'Five incoming student wellbeing referrals require an accountable lead across Counselling and Academic Mentoring.',
    nextStep: 'Confirm shared consent boundary and assign a primary coordinator when Track 03 case routing is enabled.',
  },
  {
    id: 'checkins',
    title: '2 upcoming check-ins without session notes',
    subtitle: 'Prepare coordination brief prior to appointment',
    actionLabel: 'Open',
    urgent: true,
    summary: 'Two scheduled student check-ins within the next 48 hours do not yet have a pre-session summary attached.',
    nextStep: 'Review latest student update history and draft a brief note before the session.',
  },
  {
    id: 'module-slot',
    title: 'Phase 2 module slot ready',
    subtitle: 'Case timelines and staff collaboration plug in here',
    actionLabel: 'Inspect',
    urgent: false,
    summary: 'The support-staff workspace is connected to RBAC, HTTP-only session auth, and department attribution.',
    nextStep: 'Track 03 or Track 04 modules can attach directly to this layout without changing auth or database foundations.',
  },
];

export function StaffDashboardPage() {
  const { user } = useAuth();
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [timeframe, setTimeframe] = useState<'week' | 'month'>('week');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [acknowledgedIds, setAcknowledgedIds] = useState<string[]>([]);

  const visibleQueue = INITIAL_QUEUE.filter(
    (item) => (!urgentOnly || item.urgent) && !acknowledgedIds.includes(item.id),
  );
  const selectedItem = INITIAL_QUEUE.find((item) => item.id === selectedItemId) ?? null;

  return (
    <DashboardLayout
      title="Support team workspace"
      subtitle="Shared case coordination · Phase 1 foundation · Synthetic preview data"
      primaryActionLabel={urgentOnly ? 'Showing urgent triage' : 'Team triage'}
      secondaryActionLabel={timeframe === 'week' ? 'This week' : 'Last 30 days'}
      onPrimaryAction={() => setUrgentOnly((prev) => !prev)}
      onSecondaryAction={() => setTimeframe((prev) => (prev === 'week' ? 'month' : 'week'))}
    >
      <div className="space-y-5">
        <KpiGrid
          stats={[
            {
              label: 'Assigned support circles',
              value: timeframe === 'week' ? '34' : '118',
              caption: timeframe === 'week' ? 'Active across your team' : 'Last 30 days preview',
              tone: 'olive',
            },
            {
              label: 'Pending handoffs',
              value: String(Math.max(0, 5 - acknowledgedIds.filter((id) => id === 'handoffs').length * 5)),
              caption: 'Awaiting department review',
              tone: 'terracotta',
            },
            {
              label: timeframe === 'week' ? 'Same-week check-ins' : '30-day check-ins',
              value: timeframe === 'week' ? '19' : '74',
              caption: 'Scheduled appointments',
              tone: 'olive',
            },
            {
              label: 'Median response time',
              value: timeframe === 'week' ? '4.2 hrs' : '3.8 hrs',
              caption: 'First staff acknowledgement',
              tone: 'olive',
            },
          ]}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          <ShareBreakdownCard
            title="Active caseload · by support domain"
            subtitle="Placeholder distribution for Track 03 / Track 04 modules"
            slices={
              timeframe === 'week'
                ? [
                    { label: 'Mental wellbeing', value: 14, percent: '41.2%', color: '#4F6340' },
                    { label: 'Academic mentoring', value: 9, percent: '26.5%', color: '#5F757E' },
                    { label: 'Financial hardship', value: 6, percent: '17.6%', color: '#C49645' },
                    { label: 'Accessibility', value: 5, percent: '14.7%', color: '#A5B29E' },
                  ]
                : [
                    { label: 'Mental wellbeing', value: 48, percent: '40.7%', color: '#4F6340' },
                    { label: 'Academic mentoring', value: 33, percent: '28.0%', color: '#5F757E' },
                    { label: 'Financial hardship', value: 21, percent: '17.8%', color: '#C49645' },
                    { label: 'Accessibility', value: 16, percent: '13.5%', color: '#A5B29E' },
                  ]
            }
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
          <div className="space-y-4 lg:col-span-2">
            {visibleQueue.length > 0 ? (
              <AttentionListCard
                title={urgentOnly ? 'Staff action queue · urgent triage' : 'Staff action queue'}
                rows={visibleQueue.map((item) => ({
                  title: item.title,
                  subtitle: item.subtitle,
                  actionLabel: item.actionLabel,
                  onAction: () => setSelectedItemId(item.id),
                }))}
              />
            ) : (
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-6">
                  <div>
                    <p className="text-sm font-medium text-ink-900">All visible queue items acknowledged</p>
                    <p className="mt-1 text-xs text-ink-500">
                      Reset filters or restore preview queue items at any time.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setUrgentOnly(false);
                      setAcknowledgedIds([]);
                      setSelectedItemId(null);
                    }}
                  >
                    Restore queue
                  </Button>
                </CardContent>
              </Card>
            )}

            {selectedItem && (
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{selectedItem.title}</CardTitle>
                      <CardDescription>{selectedItem.subtitle}</CardDescription>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedItemId(null)}
                      aria-label="Close detail panel"
                      className="rounded-lg p-1 text-ink-400 hover:bg-row hover:text-ink-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-1 text-xs">
                  <p className="leading-relaxed text-ink-700">{selectedItem.summary}</p>
                  <div className="rounded-lg bg-row px-3.5 py-2.5 text-ink-600">
                    <span className="font-medium text-ink-900">Recommended action: </span>
                    {selectedItem.nextStep}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => {
                        setAcknowledgedIds((prev) =>
                          prev.includes(selectedItem.id) ? prev : [...prev, selectedItem.id],
                        );
                        setSelectedItemId(null);
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark reviewed
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setSelectedItemId(null)}>
                      Close
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Staff profile</CardTitle>
              <CardDescription>Verified support staff session</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
                <span className="shrink-0 text-ink-500">Name</span>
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
                <span className="shrink-0 text-ink-500">Role policy</span>
                <Badge variant="olive">{user?.role}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="shrink-0 text-ink-500">Account status</span>
                <Badge variant="sand">{user?.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
