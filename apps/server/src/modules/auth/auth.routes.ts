import { Router, type Router as ExpressRouter } from 'express';
import { loginSchema, registerSchema } from '@student-wellbeing/shared';
import { authenticate } from '../../middleware/auth.js';
import { authRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validateBody.js';
import {
  getCsrfHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  oauthCallbackHandler,
  oauthStartHandler,
  registerHandler,
} from './auth.controller.js';

const router: ExpressRouter = Router();

router.get('/csrf', getCsrfHandler);
router.post('/register', authRateLimiter, validateBody(registerSchema), registerHandler);
router.post('/login', authRateLimiter, validateBody(loginSchema), loginHandler);
router.post('/logout', logoutHandler);
router.get('/me', authenticate, meHandler);

router.get('/google', oauthStartHandler('google'));
router.get('/google/callback', oauthCallbackHandler('google'));

export default router;
