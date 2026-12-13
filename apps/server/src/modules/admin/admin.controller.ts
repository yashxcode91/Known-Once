import type { NextFunction, Request, Response } from 'express';
import type {
  CreateDepartmentInput,
  CreateServiceInput,
  UpdateAdminUserInput,
  UpdateDepartmentInput,
  UpdateReferralInput,
  UpdateServiceInput,
} from '@student-wellbeing/shared';
import {
  createAdminService,
  createDepartment,
  deactivateDepartment,
  deleteAdminService,
  getAdminReports,
  listAdminServices,
  listAdminUsers,
  listDepartments,
  listReferrals,
  updateAdminService,
  updateAdminUser,
  updateDepartment,
  updateReferral,
} from './admin.service.js';

type Handler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

function wrap(handler: Handler): Handler {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (err) {
      next(err);
    }
  };
}

export const listDepartmentsHandler = wrap(async (_req, res) => {
  const result = await listDepartments();
  res.status(200).json(result);
});

export const createDepartmentHandler = wrap(async (req, res) => {
  const department = await createDepartment(req.body as CreateDepartmentInput);
  res.status(201).json({ department });
});

export const updateDepartmentHandler = wrap(async (req, res) => {
  const department = await updateDepartment(String(req.params.id), req.body as UpdateDepartmentInput);
  res.status(200).json({ department });
});

export const deactivateDepartmentHandler = wrap(async (req, res) => {
  const department = await deactivateDepartment(String(req.params.id));
  res.status(200).json({ department });
});

export const listReferralsHandler = wrap(async (_req, res) => {
  const referrals = await listReferrals();
  res.status(200).json({ referrals });
});

export const updateReferralHandler = wrap(async (req, res) => {
  const referral = await updateReferral(String(req.params.id), req.body as UpdateReferralInput);
  res.status(200).json({ referral });
});

export const listAdminUsersHandler = wrap(async (_req, res) => {
  const result = await listAdminUsers();
  res.status(200).json(result);
});

export const updateAdminUserHandler = wrap(async (req, res) => {
  const user = await updateAdminUser(req.user!.id, String(req.params.id), req.body as UpdateAdminUserInput);
  res.status(200).json({ user });
});

export const listAdminServicesHandler = wrap(async (_req, res) => {
  const services = await listAdminServices();
  res.status(200).json({ services });
});

export const createAdminServiceHandler = wrap(async (req, res) => {
  const service = await createAdminService(req.body as CreateServiceInput);
  res.status(201).json({ service });
});

export const updateAdminServiceHandler = wrap(async (req, res) => {
  const service = await updateAdminService(String(req.params.slug), req.body as UpdateServiceInput);
  res.status(200).json({ service });
});

export const deleteAdminServiceHandler = wrap(async (req, res) => {
  const result = await deleteAdminService(String(req.params.slug));
  res.status(200).json(result);
});

export const getAdminReportsHandler = wrap(async (req, res) => {
  const raw = typeof req.query.days === 'string' ? req.query.days.trim() : '';
  const days = raw !== '' ? Number(raw) : 30;
  const reports = await getAdminReports(Number.isFinite(days) ? days : 30);
  res.status(200).json(reports);
});
