import { Router, type Router as ExpressRouter } from 'express';
import {
  ROLES,
  updateReferralStatusSchema,
  updateStaffAppointmentSchema,
} from '@student-wellbeing/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validateBody.js';
import {
  getStaffDashboardHandler,
  listStaffAppointmentsHandler,
  listStaffDepartmentsHandler,
  listStaffReferralsHandler,
  listStaffServicesHandler,
  listStaffStudentsHandler,
  updateStaffAppointmentHandler,
  updateStaffReferralHandler,
} from './staff.controller.js';

const router: ExpressRouter = Router();

router.use(authenticate, authorize(ROLES.SUPPORT_STAFF, ROLES.ADMIN));

router.get('/dashboard', getStaffDashboardHandler);
router.get('/referrals', listStaffReferralsHandler);
router.put('/referrals/:id', validateBody(updateReferralStatusSchema), updateStaffReferralHandler);
router.get('/appointments', listStaffAppointmentsHandler);
router.put(
  '/appointments/:id',
  validateBody(updateStaffAppointmentSchema),
  updateStaffAppointmentHandler,
);
router.get('/departments', listStaffDepartmentsHandler);
router.get('/services', listStaffServicesHandler);
router.get('/students', listStaffStudentsHandler);

export default router;
