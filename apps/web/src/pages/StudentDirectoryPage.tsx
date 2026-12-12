import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CalendarPlus, MapPin, MessageSquareHeart } from 'lucide-react';
import {
  CATEGORY_LABELS,
  SUPPORT_REQUEST_CATEGORIES,
  type SupportRequestCategory,
  type SupportService,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { CategoryIcon } from '@/components/student/CategoryIcon';
import {
  FormError,
  LoadingState,
  Select,
} from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchStudentDirectory } from '@/services/student.service';
import { cn } from '@/lib/utils';

type CategoryFilter = 'ALL' | SupportRequestCategory;

function CapacityBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const isHigh = clamped >= 90;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-ink-400">Service availability</span>
        <span className={cn('font-medium tabular-nums', isHigh ? 'text-terracotta-600' : 'text-ink-500')}>
          {clamped}% used
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-row">
        <div
          className={cn('h-full rounded-full', isHigh ? 'bg-terracotta-500' : 'bg-olive-500')}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function StudentDirectoryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');

  const directoryQuery = useQuery({
    queryKey: ['student-directory'],
    queryFn: fetchStudentDirectory,
  });

  const filteredServices = useMemo<SupportService[]>(() => {
    const all = directoryQuery.data ?? [];
    const term = search.trim().toLowerCase();
    return all.filter((service) => {
      if (categoryFilter !== 'ALL' && service.category !== categoryFilter) return false;
      if (!term) return true;
      return (
        service.name.toLowerCase().includes(term) ||
        service.description.toLowerCase().includes(term) ||
        service.location.toLowerCase().includes(term) ||
        CATEGORY_LABELS[service.category].toLowerCase().includes(term)
      );
    });
  }, [directoryQuery.data, search, categoryFilter]);

  return (
    <DashboardLayout
      title="Support directory"
      subtitle="Counselling, academic mentoring, and financial support services"
      primaryActionLabel="My appointments"
      primaryActionTo="/dashboard/student/appointments"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/student"
    >
      <div className="space-y-5">
        <Card>
          <CardContent className="grid gap-3 pt-5 sm:grid-cols-[1fr_240px]">
            <Input
              type="search"
              placeholder="Search services by name, keyword, or location…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search support services"
            />
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)}
            >
              <option value="ALL">All categories</option>
              {SUPPORT_REQUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
          </CardContent>
        </Card>

        {directoryQuery.isLoading ? (
          <LoadingState label="Loading support services…" />
        ) : directoryQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load the support directory. Please try again." />
            <Button variant="outline" size="sm" onClick={() => directoryQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : filteredServices.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <BookOpen className="mx-auto h-5 w-5 text-ink-400" />
              <p className="mt-3 text-sm font-medium text-ink-900">No services match your search</p>
              <p className="mt-1 text-xs text-ink-500">Try a different keyword or category.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map((service) => (
              <Card
                key={service.id}
                className="flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(34,37,32,0.10)]"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryIcon category={service.category} />
                      <CardTitle className="text-base">{service.name}</CardTitle>
                    </div>
                    <Badge variant="olive" className="shrink-0">
                      {CATEGORY_LABELS[service.category]}
                    </Badge>
                  </div>
                  <CardDescription className="leading-relaxed">{service.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4 pt-2">
                  <div className="space-y-1.5 text-xs text-ink-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                      {service.location}
                    </p>
                    <p className="truncate">{service.contact}</p>
                  </div>

                  <CapacityBar percent={service.capacityPercent} />

                  <div className="mt-auto flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => navigate(`/dashboard/student/appointments?service=${service.id}`)}
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Book appointment
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/dashboard/student/requests?service=${service.id}`)}
                    >
                      <MessageSquareHeart className="h-3.5 w-3.5" />
                      Request support
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
