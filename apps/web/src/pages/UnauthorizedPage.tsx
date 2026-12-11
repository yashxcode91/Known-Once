import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { getDashboardPathForRole, useAuth } from '@/hooks/useAuth';

export function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <Card className="w-full max-w-md text-center">
        <CardContent className="p-8">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-terracotta-50 text-terracotta-600">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-ink-900">Access restricted</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-500">
            You do not have permission to view this workspace. If you believe this is an error,
            contact your university administrator.
          </p>
          <div className="mt-6">
            <Link to={user ? getDashboardPathForRole(user.role) : '/'}>
              <Button size="sm">Return to dashboard</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
