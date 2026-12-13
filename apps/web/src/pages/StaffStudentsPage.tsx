import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { FormError, LoadingState, Select } from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchStaffDepartments, fetchStaffStudents } from '@/services/staff.service';

export function StaffStudentsPage() {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  const studentsQuery = useQuery({
    queryKey: ['staff-students'],
    queryFn: fetchStaffStudents,
  });

  const departmentsQuery = useQuery({
    queryKey: ['staff-departments'],
    queryFn: fetchStaffDepartments,
  });

  const students = studentsQuery.data ?? [];
  const departments = (departmentsQuery.data?.departments ?? []).filter((d) => d.isActive);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return students.filter((student) => {
      if (departmentFilter !== 'ALL' && student.department !== departmentFilter) return false;
      if (!term) return true;
      return (
        student.fullName.toLowerCase().includes(term) ||
        student.email.toLowerCase().includes(term) ||
        (student.username ?? '').toLowerCase().includes(term) ||
        (student.studentIdentifier ?? '').toLowerCase().includes(term) ||
        (student.department ?? '').toLowerCase().includes(term)
      );
    });
  }, [students, search, departmentFilter]);

  return (
    <DashboardLayout
      title="Student directory"
      subtitle="Registered student profiles, faculty affiliation, and live referral/appointment counts"
      primaryActionLabel="Service queue"
      primaryActionTo="/dashboard/staff/queue"
      secondaryActionLabel="Collaboration"
      secondaryActionTo="/dashboard/staff/collaboration"
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_240px_auto] sm:items-center">
          <Input
            placeholder="Search by name, email, username, or student ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search students"
          />
          <Select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by faculty"
          >
            <option value="ALL">All departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.name}>
                {dept.name} ({dept.code})
              </option>
            ))}
          </Select>
          <span className="text-xs text-ink-500">
            Showing {filtered.length} of {students.length} students
          </span>
        </div>

        {studentsQuery.isLoading && <LoadingState label="Loading student directory…" />}

        {studentsQuery.isError && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <FormError message="Could not load student directory." />
              <Button variant="outline" size="sm" onClick={() => void studentsQuery.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {!studentsQuery.isLoading && !studentsQuery.isError && filtered.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-start gap-2 p-6">
              <Users className="h-6 w-6 text-olive-600" />
              <p className="text-sm font-medium text-ink-900">
                No students match the selected search or department filter.
              </p>
            </CardContent>
          </Card>
        )}

        {filtered.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((student) => (
              <Card key={student.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink-900">{student.fullName}</p>
                        {student.studentIdentifier && (
                          <Badge variant="sand">{student.studentIdentifier}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-ink-500">{student.email}</p>
                    </div>
                    <Badge variant={student.isActive ? 'olive' : 'terracotta'}>
                      {student.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                    <span>
                      Faculty:{' '}
                      <strong className="font-medium text-ink-900">
                        {student.department ?? 'Unassigned'}
                      </strong>
                    </span>
                    {student.yearOfStudy && (
                      <span>
                        Year: <strong className="font-medium text-ink-900">{student.yearOfStudy}</strong>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      <Badge variant={student.openRequests > 0 ? 'terracotta' : 'neutral'}>
                        {student.openRequests} open requests
                      </Badge>
                      <Badge variant="neutral">{student.resolvedRequests} resolved</Badge>
                      <Badge variant={student.scheduledAppointments > 0 ? 'olive' : 'neutral'}>
                        {student.scheduledAppointments} upcoming check-ins
                      </Badge>
                    </div>
                    <Link to={`/dashboard/staff/queue?q=${encodeURIComponent(student.email)}`}>
                      <Button variant="outline" size="sm">
                        View requests
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
