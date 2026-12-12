import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROLES } from '@student-wellbeing/shared';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider, getDashboardPathForRole, useAuth } from '@/hooks/useAuth';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { AdminDepartmentsPage } from '@/pages/AdminDepartmentsPage';
import { AdminGovernancePage } from '@/pages/AdminGovernancePage';
import { AdminLoginPage } from '@/pages/AdminLoginPage';
import { AdminOutcomesPage } from '@/pages/AdminOutcomesPage';
import { AdminReferralsPage } from '@/pages/AdminReferralsPage';
import { AdminServicesPage } from '@/pages/AdminServicesPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { StaffDashboardPage } from '@/pages/StaffDashboardPage';
import { StudentAppointmentsPage } from '@/pages/StudentAppointmentsPage';
import { StudentDashboardPage } from '@/pages/StudentDashboardPage';
import { StudentDirectoryPage } from '@/pages/StudentDirectoryPage';
import { StudentProfilePage } from '@/pages/StudentProfilePage';
import { StudentRequestsPage } from '@/pages/StudentRequestsPage';
import { StudentResourcesPage } from '@/pages/StudentResourcesPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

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
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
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
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
