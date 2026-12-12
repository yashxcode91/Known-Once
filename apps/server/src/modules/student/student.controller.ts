import type { NextFunction, Request, Response } from 'express';
import {
  GUIDANCE_RESOURCES,
  type CreateAppointmentInput,
  type CreateSupportRequestInput,
  type UpdateStudentProfileInput,
} from '@student-wellbeing/shared';
import { listActiveServices } from '../services/serviceCatalog.service.js';
import {
  cancelAppointment,
  cancelSupportRequest,
  createAppointment,
  createSupportRequest,
  getStudentPortalOverview,
  listAppointments,
  listSupportRequests,
  updateStudentProfile,
} from './student.service.js';

export async function portalOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const overview = await getStudentPortalOverview(req.user!.id);
    res.status(200).json(overview);
  } catch (err) {
    next(err);
  }
}

export async function updateProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await updateStudentProfile(req.user!.id, req.body as UpdateStudentProfileInput);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listSupportRequestsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const requests = await listSupportRequests(req.user!.id);
    res.status(200).json({ requests });
  } catch (err) {
    next(err);
  }
}

export async function createSupportRequestHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const request = await createSupportRequest(req.user!.id, req.body as CreateSupportRequestInput);
    res.status(201).json({ request });
  } catch (err) {
    next(err);
  }
}

export async function cancelSupportRequestHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const request = await cancelSupportRequest(req.user!.id, String(req.params.id));
    res.status(200).json({ request });
  } catch (err) {
    next(err);
  }
}

export async function listAppointmentsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const appointments = await listAppointments(req.user!.id);
    res.status(200).json({ appointments });
  } catch (err) {
    next(err);
  }
}

export async function createAppointmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const appointment = await createAppointment(req.user!.id, req.body as CreateAppointmentInput);
    res.status(201).json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function cancelAppointmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const appointment = await cancelAppointment(req.user!.id, String(req.params.id));
    res.status(200).json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function directoryHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const services = await listActiveServices();
    res.status(200).json({ services });
  } catch (err) {
    next(err);
  }
}

export function resourcesHandler(_req: Request, res: Response): void {
  res.status(200).json({ resources: GUIDANCE_RESOURCES });
}
