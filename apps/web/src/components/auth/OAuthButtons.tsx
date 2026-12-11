import { Button } from '@/components/ui/Button';

export type OAuthProvider = 'google';

export function getOAuthErrorMessage(code: string | null): string | null {
  switch (code) {
    case 'oauth_not_configured':
      return 'Google sign-in is not configured on the server yet. Add your Google OAuth credentials to .env or sign in with email below.';
    case 'oauth_denied':
      return 'Google sign-in was canceled. Try again or sign in with email below.';
    case 'oauth_invalid_state':
      return 'Your sign-in session expired or could not be verified. Please try again.';
    case 'oauth_unverified_email':
      return 'Your Google account must have a verified email address to sign in.';
    case 'oauth_failed':
      return 'Could not complete Google sign-in. Please try again.';
    default:
      return null;
  }
}

interface OAuthButtonsProps {
  pendingProvider: OAuthProvider | null;
  disabled?: boolean;
  onSelect: (provider: OAuthProvider) => void;
}

export function OAuthButtons({ pendingProvider, disabled, onSelect }: OAuthButtonsProps) {
  const isBusy = disabled || pendingProvider !== null;

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        className="w-full text-xs"
        disabled={isBusy}
        onClick={() => onSelect('google')}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        {pendingProvider === 'google' ? 'Redirecting to Google...' : 'Continue with Google'}
      </Button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-hairline" />
        <span className="mx-3 shrink-0 text-[11px] uppercase tracking-wider text-ink-400">
          or with email
        </span>
        <div className="flex-grow border-t border-hairline" />
      </div>
    </div>
  );
}
