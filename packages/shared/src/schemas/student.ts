import { z } from 'zod';
import {
  APPOINTMENT_MODES,
  SUPPORT_REQUEST_CATEGORIES,
  SUPPORT_REQUEST_URGENCIES,
} from '../constants/studentCatalog.js';

const clearableText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(max).nullable().optional(),
  );

export const updateStudentProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be at most 100 characters')
    .optional(),
  username: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must be at most 30 characters')
      .regex(/^[a-z0-9_.-]+$/, 'Username may only contain letters, numbers, dots, underscores, and hyphens')
      .nullable()
      .optional(),
  ),
  studentIdentifier: clearableText(50),
  department: clearableText(100),
  yearOfStudy: z
    .number({ invalid_type_error: 'Year of study must be a number' })
    .int('Year of study must be a whole number')
    .min(1, 'Year of study must be at least 1')
    .max(6, 'Year of study must be at most 6')
    .optional()
    .or(z.null()),
});

export type UpdateStudentProfileInput = z.infer<typeof updateStudentProfileSchema>;

export const createSupportRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title must be at most 120 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Please describe what you need help with (at least 10 characters)')
    .max(2000, 'Description must be at most 2000 characters'),
  category: z.enum(SUPPORT_REQUEST_CATEGORIES, {
    errorMap: () => ({ message: 'Please choose a support category' }),
  }),
  serviceId: z
    .string()
    .trim()
    .max(80)
    .optional()
    .or(z.literal('').transform(() => undefined))
    .or(z.null().transform(() => undefined)),
  urgency: z.enum(SUPPORT_REQUEST_URGENCIES).default('NORMAL'),
  preferredContact: z
    .enum(['EMAIL', 'PHONE', 'IN_PERSON'], {
      errorMap: () => ({ message: 'Please choose a preferred contact method' }),
    })
    .optional()
    .or(z.literal('').transform(() => undefined)),
});

export type CreateSupportRequestInput = z.infer<typeof createSupportRequestSchema>;

export const createAppointmentSchema = z
  .object({
    serviceId: z.string().trim().min(1, 'Please choose a university service').max(80),
    scheduledAt: z.string().datetime({ message: 'Please enter a valid date and time' }),
    mode: z.enum(APPOINTMENT_MODES).default('IN_PERSON'),
    notes: z
      .string()
      .trim()
      .max(500, 'Notes must be at most 500 characters')
      .optional()
      .or(z.literal('').transform(() => undefined)),
  })
  .refine((data) => new Date(data.scheduledAt).getTime() > Date.now(), {
    message: 'Appointments must be booked for a future date and time',
    path: ['scheduledAt'],
  });

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
