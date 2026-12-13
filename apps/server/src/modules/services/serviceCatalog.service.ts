import {
  SUPPORT_SERVICES,
  getSupportServiceById,
  type SupportRequestCategory,
  type SupportService,
} from '@student-wellbeing/shared';
import { prisma } from '../../config/prisma.js';

export interface DbSupportService {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  location: string;
  contact: string;
  capacityPercent: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

let seedingPromise: Promise<void> | null = null;

/** Seed the database catalog from the shared defaults on first use (never overwrites edits). */
export async function ensureServicesSeeded(): Promise<void> {
  if (seedingPromise) {
    return seedingPromise;
  }

  seedingPromise = (async () => {
    const existing = await prisma.supportService.findMany({ select: { slug: true } });
    if (existing.length > 0) {
      return;
    }

    await Promise.all(
      SUPPORT_SERVICES.map((service, index) =>
        prisma.supportService.upsert({
          where: { slug: service.id },
          update: {},
          create: {
            slug: service.id,
            name: service.name,
            category: service.category,
            description: service.description,
            location: service.location,
            contact: service.contact,
            capacityPercent: service.capacityPercent,
            isActive: true,
            sortOrder: index,
          },
        }),
      ),
    );
  })().finally(() => {
    seedingPromise = null;
  });

  return seedingPromise;
}

export function toStudentService(row: DbSupportService): SupportService {
  return {
    id: row.slug,
    name: row.name,
    category: row.category as SupportRequestCategory,
    description: row.description,
    location: row.location,
    contact: row.contact,
    capacityPercent: row.capacityPercent,
  };
}

export async function listAllServices(): Promise<DbSupportService[]> {
  await ensureServicesSeeded();
  return prisma.supportService.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
}

export async function listActiveServices(): Promise<SupportService[]> {
  await ensureServicesSeeded();
  const rows = await prisma.supportService.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
  return rows.map(toStudentService);
}

export async function getActiveServiceBySlug(slug: string): Promise<DbSupportService | null> {
  await ensureServicesSeeded();
  const row = await prisma.supportService.findUnique({ where: { slug } });
  if (row) {
    return row.isActive ? row : null;
  }
  const fallback = getSupportServiceById(slug);
  return fallback
    ? {
        id: fallback.id,
        slug: fallback.id,
        name: fallback.name,
        category: fallback.category,
        description: fallback.description,
        location: fallback.location,
        contact: fallback.contact,
        capacityPercent: fallback.capacityPercent,
        isActive: true,
        sortOrder: 0,
        createdAt: new Date(0),
        updatedAt: new Date(0),
      }
    : null;
}

async function buildServiceFieldMap(
  field: 'name' | 'category',
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const service of SUPPORT_SERVICES) {
    map.set(service.id, service[field]);
  }
  try {
    await ensureServicesSeeded();
    const rows =
      field === 'name'
        ? await prisma.supportService.findMany({ select: { slug: true, name: true } })
        : await prisma.supportService.findMany({ select: { slug: true, category: true } });
    for (const row of rows) {
      const value = field === 'name' ? (row as { name: string }).name : (row as { category: string }).category;
      map.set(row.slug, value);
    }
  } catch {
    // Fall back to the shared catalog values if the table is unavailable.
  }
  return map;
}

/** slug -> display name, across all services (including inactive) plus catalog fallbacks. */
export async function getServiceNameMap(): Promise<Map<string, string>> {
  return buildServiceFieldMap('name');
}

export async function getServiceCategoryMap(): Promise<Map<string, string>> {
  return buildServiceFieldMap('category');
}
