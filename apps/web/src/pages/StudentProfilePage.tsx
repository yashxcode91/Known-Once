import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { FieldLabel, FormError, FormSuccess, Select } from '@/components/student/StudentFormControls';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import { updateStudentProfile } from '@/services/student.service';

const DEPARTMENTS = [
  'Computer Science',
  'Business & Management',
  'Engineering',
  'Medicine & Health',
  'Arts & Humanities',
  'Social Sciences',
  'Natural Sciences',
  'Education',
  'Law',
  'Other',
];

export function StudentProfilePage() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName ?? '');
    setUsername(user.username ?? '');
    setStudentIdentifier(user.studentProfile?.studentIdentifier ?? '');
    setDepartment(user.studentProfile?.department ?? '');
    setYearOfStudy(user.studentProfile?.yearOfStudy ? String(user.studentProfile.yearOfStudy) : '');
  }, [user]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('Full name must be at least 2 characters.');
      return;
    }

    setIsSaving(true);
    try {
      await updateStudentProfile({
        fullName: fullName.trim(),
        username: username.trim() ? username.trim().toLowerCase() : undefined,
        studentIdentifier: studentIdentifier.trim() || undefined,
        department: department.trim() || undefined,
        yearOfStudy: yearOfStudy ? Number(yearOfStudy) : null,
      });
      await refreshUser();
      await queryClient.invalidateQueries({ queryKey: ['student-portal-overview'] });
      setSuccessMessage('Your student profile has been saved.');
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to save your profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My profile"
      subtitle="Your student wellbeing profile and account details"
      primaryActionLabel="Support requests"
      primaryActionTo="/dashboard/student/requests"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/student"
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Student wellbeing profile</CardTitle>
            <CardDescription>
              Department and year-of-study help services tailor support to you.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <ProfileStrength
              filledFields={[
                fullName.trim().length >= 2,
                username.trim().length > 0,
                studentIdentifier.trim().length > 0,
                department.trim().length > 0,
                yearOfStudy !== '',
              ]}
            />
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="profile-full-name">Full name</FieldLabel>
                  <Input
                    id="profile-full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="profile-username">
                    Username <span className="font-normal text-ink-400">(optional)</span>
                  </FieldLabel>
                  <Input
                    id="profile-username"
                    type="text"
                    autoComplete="username"
                    placeholder="e.g. alex.johnson"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="profile-student-id">
                    Student ID <span className="font-normal text-ink-400">(optional)</span>
                  </FieldLabel>
                  <Input
                    id="profile-student-id"
                    type="text"
                    placeholder="e.g. STU-2026-001"
                    value={studentIdentifier}
                    onChange={(event) => setStudentIdentifier(event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="profile-year">Year of study</FieldLabel>
                  <Select
                    id="profile-year"
                    value={yearOfStudy}
                    onChange={(event) => setYearOfStudy(event.target.value)}
                  >
                    <option value="">Select year…</option>
                    {[1, 2, 3, 4, 5, 6].map((year) => (
                      <option key={year} value={year}>
                        Year {year}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="profile-department">Department</FieldLabel>
                <Input
                  id="profile-department"
                  type="text"
                  list="student-departments"
                  placeholder="Choose your department or type your own"
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                />
                <datalist id="student-departments">
                  {DEPARTMENTS.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>

              <FormError message={errorMessage} />
              <FormSuccess message={successMessage} />

              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving…' : 'Save profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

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
                <span className="font-medium text-ink-900">
                  {user?.studentProfile?.department ?? 'Not set'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-hairline py-1.5">
                <span className="text-ink-500">Year of study</span>
                <span className="font-medium text-ink-900">
                  {user?.studentProfile?.yearOfStudy ? `Year ${user.studentProfile.yearOfStudy}` : 'Not set'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-hairline py-1.5">
                <span className="text-ink-500">Email verified</span>
                <Badge variant={user?.emailVerified ? 'olive' : 'sand'}>
                  {user?.emailVerified ? 'Verified' : 'Not verified'}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-ink-500">Status</span>
                <Badge variant="olive">{user?.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account security</CardTitle>
              <CardDescription>How your session is protected</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 pt-1 text-xs leading-relaxed text-ink-500">
              <p>
                <span className="font-semibold text-ink-900">HTTP-only cookie &amp; CSRF active.</span>{' '}
                Your sign-in session is verified by the server on every request.
              </p>
              <p>
                You can sign out any time from the sidebar. Signing out clears your session cookie
                immediately.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

function ProfileStrength({ filledFields }: { filledFields: boolean[] }) {
  const filled = filledFields.filter(Boolean).length;
  const percent = Math.round((filled / filledFields.length) * 100);

  return (
    <div className="rounded-lg bg-olive-50 px-4 py-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-olive-800">Profile strength</span>
        <span className="font-medium tabular-nums text-olive-700">
          {filled} of {filledFields.length} details · {percent}%
        </span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-olive-100">
        <div
          className="h-full rounded-full bg-olive-500 transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-olive-700/80">
        {percent === 100
          ? 'Your profile is complete — services can tailor support to you.'
          : 'Add your department and year of study so services can tailor support to you.'}
      </p>
    </div>
  );
}
