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

      {/* Full-Screen Hero */}
      <section className="border-b border-hairline bg-surface/60">
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col justify-center px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-4xl">
            <Badge variant="olive" className="mb-5">
              University Student Wellbeing Platform
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl lg:text-6xl leading-[1.08]">
              Tell it once. Supported throughout.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ink-700">
              University life can bring unexpected moments—academic pressure, homesickness,
              financial worry, health changes, or difficulty settling in. Known Once brings campus
              counselling, academic mentoring, financial hardship advice, accessibility plans, and
              housing support together into one calm, connected place.
            </p>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-500">
              Instead of repeating sensitive details to five different offices, you share what
              matters once, decide what stays private or anonymous, and move smoothly between the
              support teams who are here to help you thrive.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {isAuthenticated && user ? (
                <Link to={getDashboardPathForRole(user.role)}>
                  <Button size="lg">
                    Continue to your workspace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg">
                      Create student account
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <a href="#services">
                    <Button variant="outline" size="lg">
                      Explore campus services
                    </Button>
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="mt-12 grid gap-4 border-t border-hairline pt-8 sm:grid-cols-3">
            <div className="rounded-xl bg-row/80 p-5">
              <p className="text-xs font-semibold text-olive-700">Emotional & Mental Wellbeing</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                Confidential one-to-one counselling, peer guidance, and early check-ins whenever life
                at university feels overwhelming.
              </p>
            </div>
            <div className="rounded-xl bg-row/80 p-5">
              <p className="text-xs font-semibold text-olive-700">Academic & Access Support</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                Study mentoring, deadline adjustments, and personalised accessibility plans aligned
                quietly across your faculty.
              </p>
            </div>
            <div className="rounded-xl bg-row/80 p-5">
              <p className="text-xs font-semibold text-olive-700">Practical & Everyday Help</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                Dedicated guidance for emergency hardship grants, student budgeting, tenancy questions,
                and campus accommodation.
              </p>
            </div>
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
