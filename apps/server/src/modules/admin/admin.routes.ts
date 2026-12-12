import { Router, type Router as ExpressRouter } from 'express';
import {
  ROLES,
  createDepartmentSchema,
  createServiceSchema,
  updateAdminUserSchema,
  updateDepartmentSchema,
  updateReferralStatusSchema,
  updateServiceSchema,
} from '@student-wellbeing/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validateBody.js';
import {
  createAdminServiceHandler,
  createDepartmentHandler,
  deactivateDepartmentHandler,
  deleteAdminServiceHandler,
  getAdminReportsHandler,
  listAdminServicesHandler,
  listAdminUsersHandler,
  listDepartmentsHandler,
  listReferralsHandler,
  updateAdminServiceHandler,
  updateAdminUserHandler,
  updateDepartmentHandler,
  updateReferralHandler,
} from './admin.controller.js';

const router: ExpressRouter = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/departments', listDepartmentsHandler);
router.post('/departments', validateBody(createDepartmentSchema), createDepartmentHandler);
router.put('/departments/:id', validateBody(updateDepartmentSchema), updateDepartmentHandler);
router.delete('/departments/:id', deactivateDepartmentHandler);

router.get('/referrals', listReferralsHandler);
router.put('/referrals/:id', validateBody(updateReferralStatusSchema), updateReferralHandler);

router.get('/users', listAdminUsersHandler);
router.put('/users/:id', validateBody(updateAdminUserSchema), updateAdminUserHandler);

router.get('/services', listAdminServicesHandler);
router.post('/services', validateBody(createServiceSchema), createAdminServiceHandler);
router.put('/services/:slug', validateBody(updateServiceSchema), updateAdminServiceHandler);
router.delete('/services/:slug', deleteAdminServiceHandler);

router.get('/reports', getAdminReportsHandler);

export default router;
