import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <Card className="w-full max-w-md text-center">
        <CardContent className="p-8">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-olive-100 text-olive-700">
            <Compass className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-ink-900">Page not found</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-500">
            The page you are looking for does not exist or has been moved.
          </p>
          <div className="mt-6">
            <Link to="/">
              <Button size="sm">Back to home</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
