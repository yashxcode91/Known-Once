import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROLES } from '@student-wellbeing/shared';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider, getDashboardPathForRole, useAuth } from '@/hooks/useAuth';

const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const AdminLoginPage = lazy(() => import('@/pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const UnauthorizedPage = lazy(() => import('@/pages/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage })));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const StudentDashboardPage = lazy(() =>
  import('@/pages/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage })),
);
const StudentRequestsPage = lazy(() =>
  import('@/pages/StudentRequestsPage').then((m) => ({ default: m.StudentRequestsPage })),
);
const StudentAppointmentsPage = lazy(() =>
  import('@/pages/StudentAppointmentsPage').then((m) => ({ default: m.StudentAppointmentsPage })),
);
const StudentDirectoryPage = lazy(() =>
  import('@/pages/StudentDirectoryPage').then((m) => ({ default: m.StudentDirectoryPage })),
);
const StudentResourcesPage = lazy(() =>
  import('@/pages/StudentResourcesPage').then((m) => ({ default: m.StudentResourcesPage })),
);
const StudentProfilePage = lazy(() =>
  import('@/pages/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage })),
);

const StaffDashboardPage = lazy(() =>
  import('@/pages/StaffDashboardPage').then((m) => ({ default: m.StaffDashboardPage })),
);
const StaffQueuePage = lazy(() =>
  import('@/pages/StaffQueuePage').then((m) => ({ default: m.StaffQueuePage })),
);
const StaffAppointmentsPage = lazy(() =>
  import('@/pages/StaffAppointmentsPage').then((m) => ({ default: m.StaffAppointmentsPage })),
);
const StaffCollaborationPage = lazy(() =>
  import('@/pages/StaffCollaborationPage').then((m) => ({ default: m.StaffCollaborationPage })),
);
const StaffStudentsPage = lazy(() =>
  import('@/pages/StaffStudentsPage').then((m) => ({ default: m.StaffStudentsPage })),
);

const AdminDashboardPage = lazy(() =>
  import('@/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminDepartmentsPage = lazy(() =>
  import('@/pages/AdminDepartmentsPage').then((m) => ({ default: m.AdminDepartmentsPage })),
);
const AdminReferralsPage = lazy(() =>
  import('@/pages/AdminReferralsPage').then((m) => ({ default: m.AdminReferralsPage })),
);
const AdminGovernancePage = lazy(() =>
  import('@/pages/AdminGovernancePage').then((m) => ({ default: m.AdminGovernancePage })),
);
const AdminOutcomesPage = lazy(() =>
  import('@/pages/AdminOutcomesPage').then((m) => ({ default: m.AdminOutcomesPage })),
);
const AdminServicesPage = lazy(() =>
  import('@/pages/AdminServicesPage').then((m) => ({ default: m.AdminServicesPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas text-ink-600">
      <div className="flex items-center gap-3 rounded-xl border border-hairline bg-white px-5 py-3 shadow-card">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-olive-700 border-t-transparent" />
        <span className="text-xs font-medium">Loading workspace…</span>
      </div>
    </div>
  );
}

function DashboardRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/staff/login" element={<LoginPage initialMode="staff" />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<DashboardRedirect />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.ADMIN]} />}>
                <Route path="/dashboard/student" element={<StudentDashboardPage />} />
                <Route path="/dashboard/student/requests" element={<StudentRequestsPage />} />
                <Route path="/dashboard/student/appointments" element={<StudentAppointmentsPage />} />
                <Route path="/dashboard/student/directory" element={<StudentDirectoryPage />} />
                <Route path="/dashboard/student/resources" element={<StudentResourcesPage />} />
                <Route path="/dashboard/student/profile" element={<StudentProfilePage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPPORT_STAFF, ROLES.ADMIN]} />}>
                <Route path="/dashboard/staff" element={<StaffDashboardPage />} />
                <Route path="/dashboard/staff/queue" element={<StaffQueuePage />} />
                <Route path="/dashboard/staff/appointments" element={<StaffAppointmentsPage />} />
                <Route path="/dashboard/staff/collaboration" element={<StaffCollaborationPage />} />
                <Route path="/dashboard/staff/students" element={<StaffStudentsPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
                <Route path="/dashboard/admin/departments" element={<AdminDepartmentsPage />} />
                <Route path="/dashboard/admin/referrals" element={<AdminReferralsPage />} />
                <Route path="/dashboard/admin/governance" element={<AdminGovernancePage />} />
                <Route path="/dashboard/admin/outcomes" element={<AdminOutcomesPage />} />
                <Route path="/dashboard/admin/configuration" element={<AdminServicesPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
