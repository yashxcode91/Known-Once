import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@student-wellbeing/shared';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/jwt.js';

export type { JwtPayload } from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
      };
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = req.cookies?.[env.COOKIE_NAME] as string | undefined;

    if (!token || typeof token !== 'string') {
      next(new UnauthorizedError('Authentication required', 'UNAUTHORIZED'));
      return;
    }

    let userId: string;
    try {
      const payload = verifyAccessToken(token);
      userId = payload.sub;
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        next(new UnauthorizedError('Session expired. Please log in again', 'TOKEN_EXPIRED'));
        return;
      }
      next(new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN'));
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      next(new UnauthorizedError('Account is inactive or no longer exists', 'UNAUTHORIZED'));
      return;
    }

    req.user = {
      id: user.id,
      role: user.role as Role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('You do not have permission to access this resource', 'FORBIDDEN'));
      return;
    }

    next();
  };
}
