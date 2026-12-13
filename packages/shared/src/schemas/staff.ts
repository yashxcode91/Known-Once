import { z } from 'zod';
import { APPOINTMENT_STATUSES } from '../constants/studentCatalog.js';

export const updateStaffAppointmentSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  notes: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(500, 'Notes cannot exceed 500 characters').nullable().optional(),
  ),
});

export type UpdateStaffAppointmentInput = z.infer<typeof updateStaffAppointmentSchema>;
