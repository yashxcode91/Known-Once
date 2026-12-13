import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { ROLES, loginSchema, type LoginInput } from '@student-wellbeing/shared';
import { BrandMark } from '@/components/BrandMark';
import {
  getOAuthErrorMessage,
  OAuthButtons,
  type OAuthProvider,
} from '@/components/auth/OAuthButtons';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getDashboardPathForRole, useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingProvider, setPendingProvider] = useState<OAuthProvider | null>(null);

  const fromLocation = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
  const fromPathname = fromLocation?.pathname;
  const fromTarget = fromPathname ? `${fromPathname}${fromLocation?.search ?? ''}` : null;
  const oauthError = getOAuthErrorMessage(searchParams.get('error'));

  const clearOAuthError = () => {
    if (searchParams.has('error')) {
      const next = new URLSearchParams(searchParams);
      next.delete('error');
      setSearchParams(next, { replace: true });
    }
  };

  const handleOAuthSelect = (provider: OAuthProvider) => {
    setServerError(null);
    clearOAuthError();
    setPendingProvider(provider);
    window.location.assign(`/api/auth/${provider}`);
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    clearOAuthError();
    try {
      const user = await login(data);
      const dashboardPath = getDashboardPathForRole(user.role);
      // Only honor a post-login redirect target that this role may access; a stale
      // `from` left by a previous session on this tab (e.g. admin -> student) must
      // not send the user to a dashboard their role cannot open.
      const allowedPrefixes =
        user.role === ROLES.ADMIN
          ? ['/dashboard/student', '/dashboard/staff', '/dashboard/admin']
          : [dashboardPath];
      const safeFrom =
        fromPathname &&
        fromTarget &&
        allowedPrefixes.some((prefix) => fromPathname === prefix || fromPathname.startsWith(`${prefix}/`))
          ? fromTarget
          : null;
      navigate(safeFrom ?? dashboardPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to sign in. Please try again.');
      }
    }
  };

  const displayError = serverError ?? oauthError;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <Link to="/" className="mb-7">
        <BrandMark />
      </Link>

      <Card className="w-full max-w-md">
        <CardHeader className="p-6 pb-3">
          <CardTitle className="text-xl">Sign in to your workspace</CardTitle>
          <CardDescription>
            Continue with single sign-on or enter your university credentials.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-3 space-y-4">
          {displayError && (
            <div className="rounded-lg border border-terracotta-500/30 bg-terracotta-50 px-3.5 py-2.5 text-xs font-medium text-terracotta-600">
              {displayError}
            </div>
          )}

          <OAuthButtons
            pendingProvider={pendingProvider}
            disabled={isSubmitting}
            onSelect={handleOAuthSelect}
          />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-700">
                University email
              </label>
              <Input
                type="email"
                placeholder="you@university.edu"
                autoComplete="email"
                error={errors.email?.message}
                {...register('email', { onChange: clearOAuthError })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-700">Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                error={errors.password?.message}
                {...register('password', { onChange: clearOAuthError })}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || pendingProvider !== null}
            >
              <Lock className="h-3.5 w-3.5" />
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="pt-2 text-center text-xs text-ink-500">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-olive-700 hover:underline">
              Create student account
            </Link>
          </p>

          <p className="text-center text-xs text-ink-500">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 font-medium text-olive-700 hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Administrator sign-in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
