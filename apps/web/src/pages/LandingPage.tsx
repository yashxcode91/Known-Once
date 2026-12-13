import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  Home,
  Lock,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  SUPPORT_SERVICES,
  type SupportRequestCategory,
} from '@student-wellbeing/shared';
import { BrandMark } from '@/components/BrandMark';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { getDashboardPathForRole, useAuth } from '@/hooks/useAuth';

function ServiceIcon({ category }: { category: SupportRequestCategory }) {
  switch (category) {
    case 'MENTAL_WELLBEING':
      return <HeartHandshake className="h-4.5 w-4.5" />;
    case 'ACADEMIC':
      return <GraduationCap className="h-4.5 w-4.5" />;
    case 'FINANCIAL':
      return <Wallet className="h-4.5 w-4.5" />;
    case 'ACCESSIBILITY':
      return <BookOpen className="h-4.5 w-4.5" />;
    case 'HOUSING':
      return <Home className="h-4.5 w-4.5" />;
    default:
      return <Compass className="h-4.5 w-4.5" />;
  }
}

const PORTALS = [
  {
    id: 'student',
    badge: 'Student Portal',
    badgeVariant: 'olive' as const,
    icon: GraduationCap,
    title: 'One calm place to ask for help',
    description:
      'Students never have to repeat their story across departments. Raise concerns, book support sessions, and browse verified campus guidance.',
    highlights: [
      'Raise confidential or anonymous support requests',
      'Book in-person, video, or phone check-ins',
      '3×4 quick support guide & 6 practical wellbeing articles',
      'Clear personal privacy & consent preferences',
    ],
    primaryLabel: 'Student sign-in',
    primaryTo: '/login',
    secondaryLabel: 'Register account',
    secondaryTo: '/register',
  },
  {
    id: 'staff',
    badge: 'Support Staff',
    badgeVariant: 'sand' as const,
    icon: Users,
    title: 'Shared triage & cross-team coordination',
    description:
      'Department leads, counsellors, and mentors work from one structured view with clear ownership, pre-session context, and capacity visibility.',
    highlights: [
      'Urgent referral triage & warm team handoffs',
      'Active caseload overview by wellbeing domain',
      'Pre-appointment readiness & timely follow-ups',
      'Seamless collaboration across campus faculties',
    ],
    primaryLabel: 'Staff portal sign-in',
    primaryTo: '/staff/login',
    secondaryLabel: 'Portal switcher',
    secondaryTo: '/login?mode=staff',
  },
  {
    id: 'admin',
    badge: 'University Admin',
    badgeVariant: 'terracotta' as const,
    icon: UserCog,
    title: 'Real-time institutional oversight',
    description:
      'Service directors monitor referral demand, waiting times, department capacity, and staff coordination across the entire university.',
    highlights: [
      'Early visibility into overdue referrals & waiting lists',
      'Capacity balancing across 5 faculties & 6 support desks',
      'Campus-wide staff access & department governance',
      'Wellbeing demand trends & printable outcome reports',
    ],
    primaryLabel: 'Admin console sign-in',
    primaryTo: '/admin/login',
  },
];

const WELLBEING_PILLARS = [
  {
    icon: HeartHandshake,
    title: 'Tell it once, never five times',
    description:
      'Explain what you are going through once when you reach out. Approved campus advisors can review shared context with your consent, sparing you repetitive intake forms.',
    tags: ['Continuous care', 'Consent-led sharing'],
  },
  {
    icon: EyeOff,
    title: 'Private & anonymous options',
    description:
      'Whether you want a confidential counselling session or need to raise an anonymous concern first, every pathway respects personal boundaries and emotional safety.',
    tags: ['Anonymous concern option', 'Judgement-free'],
  },
  {
    icon: ShieldCheck,
    title: 'Trusted university boundaries',
    description:
      'Separate portals for students, faculty support staff, and service directors keep sensitive personal conversations visible only to the people supporting you.',
    tags: ['Verified staff only', 'Safe campus spaces'],
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Set up your space',
    desc: 'Create your student account in under a minute and add your faculty and study details so support teams understand your context.',
  },
  {
    step: '02',
    title: 'Reach out or book a chat',
    desc: 'Explore the campus support directory, use the 3×4 quick guide, raise a concern openly or anonymously, or schedule an appointment.',
  },
  {
    step: '03',
    title: 'Coordinated advisor care',
    desc: 'Specialists across counselling, academic mentoring, finance, accessibility, and housing work together without asking you to repeat your history.',
  },
  {
    step: '04',
    title: 'Balanced campus support',
    desc: 'University coordinators track service waiting times and department capacity so every faculty receives timely care all term.',
  },
];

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

      {/* Role Portals Section */}
      <section id="portals" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-olive-700 uppercase">
              Dedicated Workspaces
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">
              Tailored portals for students, staff, and coordinators
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-ink-500">
            Every role sees a clear, purpose-built view designed around timely student care and
            respectful confidentiality.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <Card key={portal.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-olive-100 text-olive-700">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <Badge variant={portal.badgeVariant}>{portal.badge}</Badge>
                  </div>
                  <CardTitle className="text-base">{portal.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {portal.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-0">
                  <ul className="space-y-2 border-t border-hairline pt-4">
                    {portal.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-ink-700">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-olive-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link to={portal.primaryTo} className="flex-1">
                      <Button variant="primary" size="sm" className="w-full">
                        {portal.primaryLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    {portal.secondaryTo && portal.secondaryLabel && (
                      <Link to={portal.secondaryTo}>
                        <Button variant="outline" size="sm">
                          {portal.secondaryLabel}
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* University Support Services Catalog */}
      <section id="services" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-olive-700 uppercase">
              University Support Directory
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">
              Six connected campus support desks
            </h2>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-olive-700 hover:underline"
          >
            Sign in to book an appointment or raise a request
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORT_SERVICES.map((service) => (
            <Card key={service.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-row text-olive-700">
                    <ServiceIcon category={service.category} />
                  </div>
                  <Badge variant="sand">{CATEGORY_LABELS[service.category]}</Badge>
                </div>
                <CardTitle className="text-sm">{service.name}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {service.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between border-t border-hairline pt-3 text-[11px] text-ink-500">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                    <span className="truncate">{service.location}</span>
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Wellbeing, Privacy & Care Philosophy */}
      <section id="wellbeing" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-7">
          <p className="text-xs font-semibold tracking-wider text-olive-700 uppercase">
            Student Care & Confidentiality
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">
            Designed around student trust, dignity, and continuity
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-500">
            Asking for help during university life should feel calm and human—not like navigating
            disconnected forms across separate offices.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {WELLBEING_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title}>
                <CardHeader>
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-olive-100 text-olive-700">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <CardTitle>{pillar.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {pillar.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-1.5">
                    {pillar.tags.map((tag) => (
                      <Badge key={tag} variant="neutral">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-10 pb-16 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How support flows on Known Once</CardTitle>
            <CardDescription>
              Four gentle steps from reaching out to coordinated university care
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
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
            <Link to="/login" className="font-medium text-ink-700 hover:underline">
              Student sign-in
            </Link>
            <Link to="/register" className="font-medium text-ink-700 hover:underline">
              Register
            </Link>
            <Link to="/staff/login" className="font-medium text-olive-700 hover:underline">
              Support staff sign-in
            </Link>
            <Link to="/admin/login" className="font-medium text-olive-700 hover:underline">
              Administrator sign-in
            </Link>
            <span>University Student Wellbeing Platform</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
