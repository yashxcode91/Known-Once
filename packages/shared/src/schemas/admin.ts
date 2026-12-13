import { z } from 'zod';
import { ROLES } from '../constants/roles.js';
import {
  SUPPORT_REQUEST_CATEGORIES,
  SUPPORT_REQUEST_STATUSES,
} from '../constants/studentCatalog.js';

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (v === null || (typeof v === 'string' && v.trim() === '') ? undefined : v),
    z.string().trim().max(max).optional(),
  );

const clearableText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(max).nullable().optional(),
  );

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name must be at least 2 characters').max(100),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Code must be at least 2 characters')
    .max(10, 'Code must be at most 10 characters')
    .regex(/^[A-Z0-9-]+$/, 'Code may only contain letters, numbers, and hyphens'),
  category: z.enum(SUPPORT_REQUEST_CATEGORIES).optional().or(z.null()),
  description: optionalText(500),
  location: optionalText(150),
  leadName: optionalText(100),
  capacityPercent: z.number().int().min(0).max(100).default(0),
  isActive: z.boolean().default(true),
});

export const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2)
    .max(10)
    .regex(/^[A-Z0-9-]+$/, 'Code may only contain letters, numbers, and hyphens')
    .optional(),
  category: z.enum(SUPPORT_REQUEST_CATEGORIES).optional().or(z.null()),
  description: clearableText(500),
  location: clearableText(150),
  leadName: clearableText(100),
  capacityPercent: z.number().int().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;

export const updateReferralStatusSchema = z.object({
  status: z.enum(SUPPORT_REQUEST_STATUSES).optional(),
  serviceId: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(80).nullable().optional(),
  ),
});

export type UpdateReferralInput = z.infer<typeof updateReferralStatusSchema>;

export const updateAdminUserSchema = z.object({
  role: z.enum([ROLES.STUDENT, ROLES.SUPPORT_STAFF, ROLES.ADMIN]).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(100),
  category: z.enum(SUPPORT_REQUEST_CATEGORIES, {
    errorMap: () => ({ message: 'Please choose a support category' }),
  }),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),
  location: z.string().trim().min(1, 'Location is required').max(200),
  contact: z.string().trim().min(1, 'Contact is required').max(200),
  capacityPercent: z.number().int().min(0).max(100).default(0),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const updateServiceSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  category: z.enum(SUPPORT_REQUEST_CATEGORIES).optional(),
  description: z.string().trim().min(10).max(1000).optional(),
  location: z.string().trim().min(1).max(200).optional(),
  contact: z.string().trim().min(1).max(200).optional(),
  capacityPercent: z.number().int().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
