import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { registerSchema, type RegisterInput } from '@student-wellbeing/shared';
import { BrandMark } from '@/components/BrandMark';
import {
  getOAuthErrorMessage,
  OAuthButtons,
  type OAuthProvider,
} from '@/components/auth/OAuthButtons';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingProvider, setPendingProvider] = useState<OAuthProvider | null>(null);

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
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterInput) => {
    setServerError(null);
    clearOAuthError();
    try {
      await registerUser(data);
      navigate('/login', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Registration failed. Please try again.');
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
          <CardTitle className="text-xl">Create student account</CardTitle>
          <CardDescription>
            Register with Google or your university email.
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
              <label className="mb-1.5 block text-xs font-medium text-ink-700">Full name</label>
              <Input
                type="text"
                placeholder="Alex Johnson"
                autoComplete="name"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-700">
                University email
              </label>
              <Input
                type="email"
                placeholder="alex@university.edu"
                autoComplete="email"
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-700">
                Username <span className="text-ink-400 font-normal">(optional)</span>
              </label>
              <Input
                type="text"
                placeholder="alex.johnson"
                autoComplete="username"
                error={errors.username?.message}
                {...register('username')}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-700">Password</label>
              <Input
                type="password"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                error={errors.password?.message}
                {...register('password')}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-700">
                Confirm password
              </label>
              <Input
                type="password"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || pendingProvider !== null}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="pt-2 text-center text-xs text-ink-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-olive-700 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
