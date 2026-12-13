import type { NextFunction, Request, Response } from 'express';
import type { UpdateReferralInput, UpdateStaffAppointmentInput } from '@student-wellbeing/shared';
import {
  getStaffDashboardOverview,
  listStaffAppointments,
  listStaffDepartments,
  listStaffReferrals,
  listStaffServices,
  listStaffStudents,
  updateStaffAppointment,
  updateStaffReferral,
} from './staff.service.js';

export async function getStaffDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const overview = await getStaffDashboardOverview(req.user!.id);
    res.status(200).json(overview);
  } catch (err) {
    next(err);
  }
}

export async function listStaffReferralsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const referrals = await listStaffReferrals();
    res.status(200).json({ referrals });
  } catch (err) {
    next(err);
  }
}

export async function updateStaffReferralHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const referral = await updateStaffReferral(
      String(req.params.id),
      req.body as UpdateReferralInput,
    );
    res.status(200).json({ referral });
  } catch (err) {
    next(err);
  }
}

export async function listStaffAppointmentsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const appointments = await listStaffAppointments();
    res.status(200).json({ appointments });
  } catch (err) {
    next(err);
  }
}

export async function updateStaffAppointmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const appointment = await updateStaffAppointment(
      String(req.params.id),
      req.body as UpdateStaffAppointmentInput,
    );
    res.status(200).json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function listStaffDepartmentsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await listStaffDepartments();
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listStaffServicesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const services = await listStaffServices();
    res.status(200).json({ services });
  } catch (err) {
    next(err);
  }
}

export async function listStaffStudentsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const students = await listStaffStudents();
    res.status(200).json({ students });
  } catch (err) {
    next(err);
  }
}
