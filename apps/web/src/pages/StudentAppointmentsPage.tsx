import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import {
  APPOINTMENT_MODE_LABELS,
  APPOINTMENT_MODES,
  APPOINTMENT_STATUS_LABELS,
  SUPPORT_SERVICES,
  type SafeAppointment,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  AppointmentDateBlock,
  FieldLabel,
  FormError,
  FormSuccess,
  LoadingState,
  Select,
  formatAppointmentDateTime,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ApiError } from '@/lib/api';
import {
  cancelAppointment,
  createAppointment,
  fetchAppointments,
  fetchStudentDirectory,
} from '@/services/student.service';

export function StudentAppointmentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [serviceId, setServiceId] = useState(searchParams.get('service') ?? '');
  const [scheduledAtLocal, setScheduledAtLocal] = useState('');
  const [mode, setMode] = useState<(typeof APPOINTMENT_MODES)[number]>('IN_PERSON');
  const [notes, setNotes] = useState('');

  const appointmentsQuery = useQuery({
    queryKey: ['student-appointments'],
    queryFn: fetchAppointments,
  });

  const directoryQuery = useQuery({
    queryKey: ['student-directory'],
    queryFn: fetchStudentDirectory,
  });
  const services = directoryQuery.data ?? SUPPORT_SERVICES;

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelAppointment(id),
    onSuccess: async () => {
      setErrorMessage(null);
      setSuccessMessage('Appointment cancelled.');
      await queryClient.invalidateQueries({ queryKey: ['student-appointments'] });
      await queryClient.invalidateQueries({ queryKey: ['student-portal-overview'] });
    },
    onError: (err) => {
      setSuccessMessage(null);
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to cancel that appointment.');
    },
  });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!serviceId) {
      setErrorMessage('Please choose a university service.');
      return;
    }
    if (!scheduledAtLocal) {
      setErrorMessage('Please choose a date and time for your appointment.');
      return;
    }
    const scheduledDate = new Date(scheduledAtLocal);
    if (Number.isNaN(scheduledDate.getTime())) {
      setErrorMessage('Please enter a valid date and time.');
      return;
    }
    if (scheduledDate.getTime() <= Date.now()) {
      setErrorMessage('Appointments must be booked for a future date and time.');
      return;
    }

    try {
      await createAppointment({
        serviceId,
        scheduledAt: scheduledDate.toISOString(),
        mode,
        notes: notes.trim() || undefined,
      });
      setSuccessMessage('Appointment booked. You will find it in your upcoming appointments below.');
      setScheduledAtLocal('');
      setNotes('');
      await queryClient.invalidateQueries({ queryKey: ['student-appointments'] });
      await queryClient.invalidateQueries({ queryKey: ['student-portal-overview'] });
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to book this appointment. Please try again.');
    }
  };

  const { upcoming, others } = useMemo(() => {
    const all = appointmentsQuery.data ?? [];
    const now = Date.now();
    const upcomingList: SafeAppointment[] = [];
    const otherList: SafeAppointment[] = [];
    for (const appointment of all) {
      if (
        appointment.status === 'SCHEDULED' &&
        new Date(appointment.scheduledAt).getTime() >= now
      ) {
        upcomingList.push(appointment);
      } else {
        otherList.push(appointment);
      }
    }
    upcomingList.sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt));
    otherList.sort((a, b) => +new Date(b.scheduledAt) - +new Date(a.scheduledAt));
    return { upcoming: upcomingList, others: otherList };
  }, [appointmentsQuery.data]);

  return (
    <DashboardLayout
      title="Appointments"
      subtitle="Book, view, and cancel appointments with university support services"
      primaryActionLabel="Browse support directory"
      primaryActionTo="/dashboard/student/directory"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/student"
    >
      <div className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Book an appointment</CardTitle>
              <CardDescription>
                Choose a university service and a time that works for you.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-1">
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="appointment-service">University service</FieldLabel>
                    <Select
                      id="appointment-service"
                      value={serviceId}
                      onChange={(event) => setServiceId(event.target.value)}
                    >
                      <option value="">Choose a service…</option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="appointment-mode">Appointment type</FieldLabel>
                    <Select
                      id="appointment-mode"
                      value={mode}
                      onChange={(event) => setMode(event.target.value as (typeof APPOINTMENT_MODES)[number])}
                    >
                      {APPOINTMENT_MODES.map((value) => (
                        <option key={value} value={value}>
                          {APPOINTMENT_MODE_LABELS[value]}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="appointment-when">Date and time</FieldLabel>
                  <Input
                    id="appointment-when"
                    type="datetime-local"
                    value={scheduledAtLocal}
                    onChange={(event) => setScheduledAtLocal(event.target.value)}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="appointment-notes">
                    Notes for the service <span className="font-normal text-ink-400">(optional)</span>
                  </FieldLabel>
                  <Textarea
                    id="appointment-notes"
                    rows={3}
                    placeholder="Anything the service should know ahead of your appointment…"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </div>

                <FormError message={errorMessage} />
                <FormSuccess message={successMessage} />

                <Button type="submit" disabled={appointmentsQuery.isFetching}>
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Book appointment
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Before you book</CardTitle>
              <CardDescription>Good to know</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1 text-xs leading-relaxed text-ink-500">
              <p>
                <span className="font-semibold text-ink-900">Pick a future time.</span> Bookings
                are saved to your account straight away and appear below.
              </p>
              <p>
                <span className="font-semibold text-ink-900">Need to rearrange?</span> Cancel a
                scheduled appointment here and book a new time that suits you.
              </p>
              <p>
                <span className="font-semibold text-ink-900">New to a service?</span> Browse the
                support directory first to see what each team offers.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your appointments</CardTitle>
            <CardDescription>
              {appointmentsQuery.data
                ? `${upcoming.length} upcoming · ${others.length} past or cancelled`
                : 'Appointments booked on your account'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 pt-1">
            {appointmentsQuery.isLoading ? (
              <LoadingState label="Loading your appointments…" />
            ) : appointmentsQuery.isError ? (
              <div className="space-y-3">
                <FormError message="Unable to load your appointments. Please try again." />
                <Button variant="outline" size="sm" onClick={() => appointmentsQuery.refetch()}>
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
                    Upcoming appointments
                  </h3>
                  {upcoming.length === 0 ? (
                    <div className="rounded-lg bg-row px-4 py-6 text-center">
                      <p className="text-sm font-medium text-ink-900">No upcoming appointments</p>
                      <p className="mt-1 text-xs text-ink-500">
                        Book one above, or explore services in the support directory.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => navigate('/dashboard/student/directory')}
                      >
                        Browse support directory
                      </Button>
                    </div>
                  ) : (
                    upcoming.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex flex-col gap-3 rounded-lg bg-row px-4 py-3.5 transition-colors hover:bg-olive-50 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <AppointmentDateBlock iso={appointment.scheduledAt} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-medium text-ink-900">{appointment.serviceName}</p>
                              <Badge variant="olive">{APPOINTMENT_STATUS_LABELS[appointment.status]}</Badge>
                            </div>
                            <p className="mt-1 text-xs text-ink-500">
                              {formatAppointmentDateTime(appointment.scheduledAt)} ·{' '}
                              {APPOINTMENT_MODE_LABELS[appointment.mode]}
                            </p>
                            {appointment.notes && (
                              <p className="mt-1.5 text-xs leading-relaxed text-ink-500">{appointment.notes}</p>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="shrink-0 self-start sm:self-auto"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(appointment.id)}
                        >
                          Cancel appointment
                        </Button>
                      </div>
                    ))
                  )}
                </div>

                {others.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
                      Past &amp; cancelled
                    </h3>
                    {others.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex flex-col gap-2 rounded-lg bg-row/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink-700">{appointment.serviceName}</p>
                          <p className="mt-0.5 text-xs text-ink-500">
                            {formatAppointmentDateTime(appointment.scheduledAt)} ·{' '}
                            {APPOINTMENT_MODE_LABELS[appointment.mode]}
                          </p>
                        </div>
                        <Badge variant={appointment.status === 'CANCELLED' ? 'terracotta' : 'sand'}>
                          {APPOINTMENT_STATUS_LABELS[appointment.status]}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
