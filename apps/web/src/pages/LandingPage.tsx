import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Lock, ShieldCheck, Users } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { getDashboardPathForRole, useAuth } from '@/hooks/useAuth';

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-canvas text-ink-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-ink-500 md:flex">
            <a href="#portals" className="transition-colors hover:text-ink-900">
              Support portals
            </a>
            <a href="#services" className="transition-colors hover:text-ink-900">
              Campus services
            </a>
            <a href="#wellbeing" className="transition-colors hover:text-ink-900">
              Privacy & care
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-ink-900">
              How it works
            </a>
          </nav>

          <nav className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {isAuthenticated && user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button size="sm">
                  Open dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/staff/login" className="hidden sm:inline-flex">
                  <Button variant="ghost" size="sm">
                    Staff portal
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-14 sm:pt-20 sm:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <Badge variant="olive" className="mb-5">
              ServiceNow Student Wellbeing Challenge · Phase 1
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl leading-[1.12]">
              Coordinated, human-centered support for every student.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-500">
              Known Once unites institutional support teams and student self-service on a single,
              calm, security-first platform—ready to extend into joined-up case management or guided
              support discovery.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register">
                <Button size="lg">
                  Create student account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Sign in to portal
                </Button>
              </Link>
            </div>
          </div>

          {/* Editorial Preview Card matching dashboard aesthetic */}
          <div className="lg:col-span-5">
            <Card className="p-5">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <div>
                  <p className="text-xs font-medium text-ink-500">Platform overview</p>
                  <p className="text-sm font-semibold text-ink-900">University support readiness</p>
                </div>
                <Badge variant="olive">Phase 1 Active</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-row p-3.5">
                  <p className="text-[11px] text-ink-500">Auth cookies</p>
                  <p className="mt-1 text-xl font-semibold text-olive-600">HttpOnly</p>
                </div>
                <div className="rounded-lg bg-row p-3.5">
                  <p className="text-[11px] text-ink-500">CSRF guard</p>
                  <p className="mt-1 text-xl font-semibold text-olive-600">Enforced</p>
                </div>
                <div className="rounded-lg bg-row p-3.5">
                  <p className="text-[11px] text-ink-500">Role policies</p>
                  <p className="mt-1 text-xl font-semibold text-ink-900">3 active</p>
                </div>
                <div className="rounded-lg bg-row p-3.5">
                  <p className="text-[11px] text-ink-500">Track lock-in</p>
                  <p className="mt-1 text-xl font-semibold text-terracotta-600">Flexible</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold tracking-tight text-ink-900">
            Built on a common, extensible foundation
          </h2>
          <p className="mt-1.5 text-sm text-ink-500">
            Shared identity, role governance, and calm UI primitives supporting both challenge
            tracks.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-olive-100 text-olive-700">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <CardTitle>Defense-in-depth security</CardTitle>
              <CardDescription>
                Cost-12 bcrypt with timing equalization, HS256 HTTP-only cookies, CSRF checks, and
                Zod sanitization.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-olive-100 text-olive-700">
                <Users className="h-4.5 w-4.5" />
              </div>
              <CardTitle>Role-aware workspaces</CardTitle>
              <CardDescription>
                Server-verified views for students, support staff, and university administrators with
                extensible role enums.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-terracotta-50 text-terracotta-600">
                <Compass className="h-4.5 w-4.5" />
              </div>
              <CardTitle>Track-neutral architecture</CardTitle>
              <CardDescription>
                Modular Express + React workspace prepared for Track 03 case workflows or Track 04
                self-service portals.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-6 py-12 pb-20">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How it works</CardTitle>
            <CardDescription>Three steps from account creation to coordinated care</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-2 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Register & verify',
                desc: 'Students create an account under a strict policy with a linked StudentProfile record.',
              },
              {
                step: '02',
                title: 'Role-based routing',
                desc: 'Authenticated sessions resolve via /api/auth/me and route each user to their workspace.',
              },
              {
                step: '03',
                title: 'Modular extension',
                desc: 'Support circles, referrals, or AI self-service plug into the shared foundation cleanly.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-lg bg-row p-4">
                <span className="text-[11px] font-semibold tracking-wider text-olive-600">
                  STEP {item.step}
                </span>
                <h3 className="mt-1.5 text-sm font-semibold text-ink-900">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-500">{item.desc}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-ink-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 shrink-0 text-olive-600" />
            <span>Known Once · Tell it once. Supported throughout.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/admin/login" className="font-medium text-olive-700 hover:underline">
              Administrator sign-in
            </Link>
            <span>ServiceNow Student Wellbeing Challenge</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
