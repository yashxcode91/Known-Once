import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Compass } from 'lucide-react';
import {
  CATEGORY_LABELS,
  SUPPORT_REQUEST_CATEGORIES,
  type GuidanceResource,
  type SupportRequestCategory,
} from '@student-wellbeing/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { CategoryIcon } from '@/components/student/CategoryIcon';
import { FormError, LoadingState, Select } from '@/components/student/StudentFormControls';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { fetchGuidanceResources } from '@/services/student.service';

type CategoryFilter = 'ALL' | SupportRequestCategory;

export function StudentResourcesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [openResourceId, setOpenResourceId] = useState<string | null>(null);

  const resourcesQuery = useQuery({
    queryKey: ['student-resources'],
    queryFn: fetchGuidanceResources,
  });

  const filteredResources = useMemo<GuidanceResource[]>(() => {
    const all = resourcesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    return all.filter((resource) => {
      if (categoryFilter !== 'ALL' && resource.category !== categoryFilter) return false;
      if (!term) return true;
      return (
        resource.title.toLowerCase().includes(term) ||
        resource.summary.toLowerCase().includes(term) ||
        CATEGORY_LABELS[resource.category].toLowerCase().includes(term)
      );
    });
  }, [resourcesQuery.data, search, categoryFilter]);

  return (
    <DashboardLayout
      title="Guidance & resources"
      subtitle="Short, practical guidance for student life and wellbeing"
      primaryActionLabel="Support directory"
      primaryActionTo="/dashboard/student/directory"
      secondaryActionLabel="Overview"
      secondaryActionTo="/dashboard/student"
    >
      <div className="space-y-5">
        <Card>
          <CardContent className="grid gap-3 pt-5 sm:grid-cols-[1fr_240px]">
            <Input
              type="search"
              placeholder="Search guidance…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search guidance resources"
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

        {resourcesQuery.isLoading ? (
          <LoadingState label="Loading guidance resources…" />
        ) : resourcesQuery.isError ? (
          <div className="space-y-3 rounded-xl border border-hairline bg-white px-5 py-6">
            <FormError message="Unable to load guidance resources. Please try again." />
            <Button variant="outline" size="sm" onClick={() => resourcesQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : filteredResources.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <Compass className="mx-auto h-5 w-5 text-ink-400" />
              <p className="mt-3 text-sm font-medium text-ink-900">No guidance matches your search</p>
              <p className="mt-1 text-xs text-ink-500">Try a different keyword or category.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredResources.map((resource) => {
              const isOpen = openResourceId === resource.id;
              return (
                <Card
                  key={resource.id}
                  className="flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(34,37,32,0.10)]"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <CategoryIcon category={resource.category} />
                        <CardTitle className="text-base">{resource.title}</CardTitle>
                      </div>
                      <Badge variant="sand" className="shrink-0">
                        {CATEGORY_LABELS[resource.category]}
                      </Badge>
                    </div>
                    <CardDescription className="leading-relaxed">{resource.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-3 pt-1">
                    <p className="flex items-center gap-1.5 text-[11px] text-ink-400">
                      <BookOpen className="h-3.5 w-3.5" />
                      {resource.readMinutes} min read
                    </p>

                    {isOpen && (
                      <div className="space-y-2.5 rounded-lg bg-row px-4 py-3.5">
                        {resource.body.map((paragraph, index) => (
                          <p key={index} className="text-xs leading-relaxed text-ink-700">
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setOpenResourceId(isOpen ? null : resource.id)}
                      >
                        {isOpen ? 'Hide guidance' : 'Read guidance'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate('/dashboard/student/requests')}
                      >
                        Request support
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
