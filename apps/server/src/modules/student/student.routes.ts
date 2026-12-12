import { Router, type Router as ExpressRouter } from 'express';
import {
  createAppointmentSchema,
  createSupportRequestSchema,
  ROLES,
  updateStudentProfileSchema,
} from '@student-wellbeing/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validateBody.js';
import {
  cancelAppointmentHandler,
  cancelSupportRequestHandler,
  createAppointmentHandler,
  createSupportRequestHandler,
  directoryHandler,
  listAppointmentsHandler,
  listSupportRequestsHandler,
  portalOverviewHandler,
  resourcesHandler,
  updateProfileHandler,
} from './student.controller.js';

const router: ExpressRouter = Router();

router.use(authenticate, authorize(ROLES.STUDENT, ROLES.ADMIN));

router.get('/portal', portalOverviewHandler);
router.put('/profile', validateBody(updateStudentProfileSchema), updateProfileHandler);

router.get('/support-requests', listSupportRequestsHandler);
router.post('/support-requests', validateBody(createSupportRequestSchema), createSupportRequestHandler);
router.post('/support-requests/:id/cancel', cancelSupportRequestHandler);

router.get('/appointments', listAppointmentsHandler);
router.post('/appointments', validateBody(createAppointmentSchema), createAppointmentHandler);
router.post('/appointments/:id/cancel', cancelAppointmentHandler);

router.get('/directory', directoryHandler);
router.get('/resources', resourcesHandler);

export default router;
