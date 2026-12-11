import { Router, type Router as ExpressRouter } from 'express';
import { ROLES } from '@student-wellbeing/shared';
import { authenticate, authorize } from '../middleware/auth.js';

const router: ExpressRouter = Router();

router.get(
  '/student/overview',
  authenticate,
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  (req, res) => {
    res.status(200).json({
      scope: 'student',
      userId: req.user!.id,
      role: req.user!.role,
      message: 'Student wellbeing overview access granted',
    });
  },
);

router.get(
  '/staff/overview',
  authenticate,
  authorize(ROLES.SUPPORT_STAFF, ROLES.ADMIN),
  (req, res) => {
    res.status(200).json({
      scope: 'support_staff',
      userId: req.user!.id,
      role: req.user!.role,
      message: 'Support staff overview access granted',
    });
  },
);

router.get('/admin/overview', authenticate, authorize(ROLES.ADMIN), (req, res) => {
  res.status(200).json({
    scope: 'admin',
    userId: req.user!.id,
    role: req.user!.role,
    message: 'Administrator overview access granted',
  });
});

export default router;
