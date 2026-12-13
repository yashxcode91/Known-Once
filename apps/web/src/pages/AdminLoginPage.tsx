import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { ROLES, loginSchema, type LoginInput } from '@student-wellbeing/shared';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';

export function AdminLoginPage() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    try {
      const signedInUser = await login(data);
      if (signedInUser.role !== ROLES.ADMIN) {
        await logout();
        setServerError(
          'This sign-in is for university administrators only. Please use the main sign-in for student or support staff accounts.',
        );
        return;
      }
      navigate('/dashboard/admin', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to sign in. Please try again.');
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <Link to="/" className="mb-7">
        <BrandMark />
      </Link>

      <Card className="w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-br from-olive-800 via-olive-700 to-olive-600 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-100/90">
                Restricted access
              </p>
              <h1 className="text-lg font-semibold tracking-tight">Administrator sign-in</h1>
            </div>
          </div>
        </div>

        <CardContent className="space-y-4 p-6 pt-5">
          {user?.role === ROLES.ADMIN ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-ink-500">
                You are already signed in as an administrator ({user.email}).
              </p>
              <Button className="w-full" onClick={() => navigate('/dashboard/admin')}>
                Open admin dashboard
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
              >
                Sign out
              </Button>
            </div>
          ) : (
            <>
              {serverError && (
                <div className="rounded-lg border border-terracotta-500/30 bg-terracotta-50 px-3.5 py-2.5 text-xs font-medium text-terracotta-600">
                  {serverError}
                </div>
              )}

              <p className="text-xs leading-relaxed text-ink-500">
                University administrators only. Student and support staff accounts are not accepted
                here, and Google sign-in is not offered for administrator accounts.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label htmlFor="admin-email" className="mb-1.5 block text-xs font-medium text-ink-700">
                    Administrator email
                  </label>
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="admin@knownonce.edu"
                    autoComplete="username"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="mb-1.5 block text-xs font-medium text-ink-700">
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="pr-10"
                      error={errors.password?.message}
                      {...register('password')}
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

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isSubmitting ? 'Signing in...' : 'Sign in as administrator'}
                </Button>
              </form>
            </>
          )}

          <p className="pt-1 text-center text-xs text-ink-500">
            Student or support staff?{' '}
            <Link to="/login" className="font-medium text-olive-700 hover:underline">
              Student sign-in
            </Link>
            {' · '}
            <Link to="/staff/login" className="font-medium text-olive-700 hover:underline">
              Support staff sign-in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
