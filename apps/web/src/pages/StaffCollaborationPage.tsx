import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, FolderKanban, Mail, MapPin, RefreshCw, Users } from 'lucide-react';
import { CATEGORY_LABELS } from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { KpiGrid } from '@/components/dashboard/OverviewWidgets';
import { FormError, LoadingState } from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchStaffDepartments, fetchStaffServices } from '@/services/staff.service';

export function StaffCollaborationPage() {
  const departmentsQuery = useQuery({
    queryKey: ['staff-departments'],
    queryFn: fetchStaffDepartments,
  });
  const servicesQuery = useQuery({
    queryKey: ['staff-services'],
    queryFn: fetchStaffServices,
  });

  const deptData = departmentsQuery.data;
  const departments = (deptData?.departments ?? []).filter((d) => d.isActive);
  const services = servicesQuery.data ?? [];

  return (
    <DashboardLayout
      title="Department collaboration"
      subtitle="Cross-faculty wellbeing teams and campus support desks linked with University Admin"
      primaryActionLabel="Service queue"
      primaryActionTo="/dashboard/staff/queue"
      secondaryActionLabel="Student directory"
      secondaryActionTo="/dashboard/staff/students"
    >
      <div className="space-y-6">
        {(departmentsQuery.isLoading || servicesQuery.isLoading) && (
          <LoadingState label="Loading faculties and campus desks…" />
        )}

        {(departmentsQuery.isError || servicesQuery.isError) && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <FormError message="Could not load department collaboration data." />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void departmentsQuery.refetch();
                  void servicesQuery.refetch();
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {deptData && (
          <>
            <KpiGrid
              stats={[
                {
                  label: 'Active departments',
                  value: String(deptData.summary.activeDepartments),
                  caption: `${deptData.summary.totalDepartments} total configured`,
                  tone: 'olive',
                  icon: <FolderKanban className="h-4 w-4" />,
                },
                {
                  label: 'Linked students',
                  value: String(deptData.summary.assignedStudents),
                  caption: `${deptData.summary.unassignedStudents} without department yet`,
                  tone: 'olive',
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  label: 'Faculty support leads',
                  value: String(deptData.summary.linkedSupportStaff),
                  caption: 'Assigned SUPPORT_STAFF accounts',
                  tone: 'ink',
                  icon: <Building2 className="h-4 w-4" />,
                },
                {
                  label: 'Active support desks',
                  value: String(services.length),
                  caption: 'Live institutional services',
                  tone: 'olive',
                  icon: <ArrowRight className="h-4 w-4" />,
                },
              ]}
            />

            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-ink-900">Academic faculties & leads</h2>
                <p className="text-xs text-ink-500">
                  Departments managed in Admin Governance with live student counts and open handoffs
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {departments.map((dept) => (
                  <Card key={dept.id} className="flex flex-col justify-between">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-base">{dept.name}</CardTitle>
                            <Badge variant="sand">{dept.code}</Badge>
                          </div>
                          {dept.category && (
                            <p className="mt-1 text-xs text-ink-500">
                              Primary focus: {CATEGORY_LABELS[dept.category]}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant={dept.capacityPercent >= 85 ? 'terracotta' : 'olive'}
                        >
                          {dept.capacityPercent}% load
                        </Badge>
                      </div>
                      {dept.description && (
                        <CardDescription className="pt-1 leading-relaxed">
                          {dept.description}
                        </CardDescription>
                      )}
                    </CardHeader>

                    <CardContent className="space-y-3 pt-0">
                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-row p-3 text-xs sm:grid-cols-4">
                        <div>
                          <p className="text-[11px] text-ink-500">Students</p>
                          <p className="font-semibold text-ink-900 tabular-nums">
                            {dept.stats.students}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-ink-500">Staff</p>
                          <p className="font-semibold text-ink-900 tabular-nums">
                            {dept.stats.supportStaff}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-ink-500">Open referrals</p>
                          <p className="font-semibold text-olive-700 tabular-nums">
                            {dept.stats.openReferrals}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-ink-500">Check-ins</p>
                          <p className="font-semibold text-ink-900 tabular-nums">
                            {dept.stats.scheduledAppointments}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
                        <div className="space-y-0.5">
                          {dept.leadName && (
                            <p>
                              Lead: <span className="font-medium text-ink-900">{dept.leadName}</span>
                            </p>
                          )}
                          {dept.location && (
                            <p className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-ink-400" />
                              {dept.location}
                            </p>
                          )}
                        </div>
                        <Link to={`/dashboard/staff/queue?q=${encodeURIComponent(dept.name)}`}>
                          <Button variant="outline" size="sm">
                            Filter queue
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-ink-900">Campus support desks</h2>
                <p className="text-xs text-ink-500">
                  Central specialist desks available for staff handoffs and student bookings
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {services.map((service) => (
                  <Card key={service.slug}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="sand">{CATEGORY_LABELS[service.category]}</Badge>
                        <span className="text-xs font-medium text-ink-500">
                          {service.capacityPercent}% utilized
                        </span>
                      </div>
                      <CardTitle className="pt-1 text-sm">{service.name}</CardTitle>
                      <CardDescription className="leading-relaxed">
                        {service.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-1.5 pt-2 text-xs text-ink-500">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                        <span>{service.location}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                        <span>{service.contact}</span>
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
