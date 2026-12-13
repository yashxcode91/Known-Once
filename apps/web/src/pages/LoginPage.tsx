import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { ROLE_LABELS, ROLES, loginSchema, type LoginInput } from '@student-wellbeing/shared';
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
import { cn } from '@/lib/utils';

type LoginPortalMode = 'student' | 'staff';

export function LoginPage({ initialMode = 'student' }: { initialMode?: LoginPortalMode }) {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const modeParam = searchParams.get('mode') ?? searchParams.get('role');
  const resolvedInitialMode: LoginPortalMode =
    modeParam === 'staff' || initialMode === 'staff' ? 'staff' : 'student';

  const [portalMode, setPortalMode] = useState<LoginPortalMode>(resolvedInitialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingProvider, setPendingProvider] = useState<OAuthProvider | null>(null);

  useEffect(() => {
    if (modeParam === 'staff' || initialMode === 'staff') {
      setPortalMode('staff');
    }
  }, [modeParam, initialMode]);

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

  const switchMode = (nextMode: LoginPortalMode) => {
    setPortalMode(nextMode);
    setServerError(null);
    clearOAuthError();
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
      const signedInUser = await login(data);

      if (
        portalMode === 'staff' &&
        signedInUser.role !== ROLES.SUPPORT_STAFF &&
        signedInUser.role !== ROLES.ADMIN
      ) {
        await logout();
        setServerError(
          'This tab is for support staff accounts only. Please switch to the Student tab to sign in.',
        );
        return;
      }

      const defaultTarget =
        portalMode === 'staff' ? '/dashboard/staff' : getDashboardPathForRole(signedInUser.role);

      // Only honor a post-login redirect target that this role may access.
      const allowedPrefixes =
        signedInUser.role === ROLES.ADMIN
          ? ['/dashboard/student', '/dashboard/staff', '/dashboard/admin']
          : [getDashboardPathForRole(signedInUser.role)];
      const safeFrom =
        fromPathname &&
        fromTarget &&
        allowedPrefixes.some((prefix) => fromPathname === prefix || fromPathname.startsWith(`${prefix}/`))
          ? fromTarget
          : null;
      navigate(safeFrom ?? defaultTarget, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to sign in. Please try again.');
      }
    }
  };

  const displayError = serverError ?? oauthError;
  const isStaffMode = portalMode === 'staff';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-8 sm:py-12">
      <Link to="/" className="mb-7">
        <BrandMark />
      </Link>

      <Card className="w-full max-w-md overflow-hidden">
        {/* Role Portal Switcher */}
        <div className="grid grid-cols-3 border-b border-hairline bg-surface p-1.5 gap-1" role="tablist" aria-label="Sign-in portal">
          <button
            type="button"
            role="tab"
            aria-selected={!isStaffMode}
            onClick={() => switchMode('student')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
              !isStaffMode
                ? 'bg-white text-ink-900 shadow-xs ring-1 ring-hairline'
                : 'text-ink-500 hover:text-ink-900',
            )}
          >
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-olive-700" />
            <span>Student</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isStaffMode}
            onClick={() => switchMode('staff')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
              isStaffMode
                ? 'bg-white text-ink-900 shadow-xs ring-1 ring-hairline'
                : 'text-ink-500 hover:text-ink-900',
            )}
          >
            <UserCheck className="h-3.5 w-3.5 shrink-0 text-olive-700" />
            <span>Support Staff</span>
          </button>
          <Link
            to="/admin/login"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-ink-500 transition-colors hover:bg-row hover:text-ink-900"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-olive-700" />
            <span>Admin</span>
          </Link>
        </div>

        <CardHeader className="p-6 pb-3">
          <CardTitle className="text-xl">
            {isStaffMode ? 'Support team sign-in' : 'Sign in to your workspace'}
          </CardTitle>
          <CardDescription>
            {isStaffMode
              ? 'Access shared student coordination, triage, and staff check-ins.'
              : 'Continue with single sign-on or enter your university credentials.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 p-6 pt-3">
          {user ? (
            <div className="space-y-4 rounded-xl bg-row p-4 text-center">
              <div className="space-y-1">
                <p className="text-sm font-medium text-ink-900">
                  Signed in as {user.fullName}
                </p>
                <p className="text-xs text-ink-500">
                  {user.email} · {ROLE_LABELS[user.role]}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  className="w-full"
                  onClick={() => navigate(getDashboardPathForRole(user.role))}
                >
                  Open {ROLE_LABELS[user.role].toLowerCase()} workspace
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    await logout();
                  }}
                >
                  Sign out to switch account
                </Button>
              </div>
            </div>
          ) : (
            <>
              {displayError && (
                <div className="rounded-lg border border-terracotta-500/30 bg-terracotta-50 px-3.5 py-2.5 text-xs font-medium text-terracotta-600">
                  {displayError}
                </div>
              )}

              {!isStaffMode && (
                <OAuthButtons
                  pendingProvider={pendingProvider}
                  disabled={isSubmitting}
                  onSelect={handleOAuthSelect}
                />
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-ink-700">
                    {isStaffMode ? 'Staff email' : 'University email'}
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder={isStaffMode ? 'elena.brooks@knownonce.edu' : 'you@university.edu'}
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register('email', { onChange: clearOAuthError })}
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-ink-700">
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="pr-10"
                      error={errors.password?.message}
                      {...register('password', { onChange: clearOAuthError })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-2.5 right-3 rounded p-0.5 text-ink-400 hover:text-ink-900 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting || pendingProvider !== null}
                >
                  {isStaffMode ? <UserCheck className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {isSubmitting
                    ? 'Signing in...'
                    : isStaffMode
                      ? 'Sign in as support staff'
                      : 'Sign in'}
                </Button>
              </form>

              {isStaffMode ? (
                <p className="pt-1 text-center text-xs text-ink-500">
                  Staff accounts are provisioned by a university administrator in Governance &amp; access.
                </p>
              ) : (
                <p className="pt-2 text-center text-xs text-ink-500">
                  Don&apos;t have an account?{' '}
                  <Link to="/register" className="font-medium text-olive-700 hover:underline">
                    Create student account
                  </Link>
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
