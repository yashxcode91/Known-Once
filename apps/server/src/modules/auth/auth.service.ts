import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  DEFAULT_REGISTRATION_ROLE,
  type LoginInput,
  type RegisterInput,
  type Role,
  type SafeUser,
} from '@student-wellbeing/shared';
import { prisma } from '../../config/prisma.js';
import { ConflictError, UnauthorizedError } from '../../utils/errors.js';
import { signAccessToken } from '../../utils/jwt.js';

const BCRYPT_ROUNDS = 12;

// Real cost-12 bcrypt hash used to equalize failed-login timing when the user does not exist,
// is inactive, or is an OAuth-only user with passwordHash = null.
const DUMMY_PASSWORD_HASH =
  '$2b$12$qjD4DggasUMzpfCdibGx6OTbnzQm7SnqD2kXjdx0iErxi6E468po.';

export type UserWithProfile = {
  id: string;
  fullName: string;
  email: string;
  username: string | null;
  avatarUrl?: string | null;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  studentProfile?: {
    id: string;
    studentIdentifier: string | null;
    department: string | null;
    yearOfStudy: number | null;
  } | null;
};

export function toSafeUser(user: UserWithProfile): SafeUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
    role: user.role as Role,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    ...(user.studentProfile !== undefined
      ? {
          studentProfile: user.studentProfile
            ? {
                id: user.studentProfile.id,
                studentIdentifier: user.studentProfile.studentIdentifier,
                department: user.studentProfile.department,
                yearOfStudy: user.studentProfile.yearOfStudy,
              }
            : null,
        }
      : {}),
  };
}

export async function registerUser(input: RegisterInput): Promise<SafeUser> {
  const existingEmail = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingEmail) {
    throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
  }

  if (input.username) {
    const existingUsername = await prisma.user.findUnique({
      where: { username: input.username },
      select: { id: true },
    });

    if (existingUsername) {
      throw new ConflictError('This username is already taken', 'USERNAME_EXISTS');
    }
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  // Trusted registration policy: always assign DEFAULT_REGISTRATION_ROLE (STUDENT).
  // Privileged roles (SUPPORT_STAFF, ADMIN) can never be self-assigned.
  try {
    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        username: input.username ?? null,
        passwordHash,
        role: DEFAULT_REGISTRATION_ROLE,
        studentProfile: {
          create: {},
        },
      },
      include: {
        studentProfile: true,
      },
    });

    return toSafeUser(user);
  } catch (err) {
    // Handle TOCTOU concurrent signup race conditions enforced by PostgreSQL unique indexes
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const targets = Array.isArray(err.meta?.target) ? err.meta.target.map(String) : [];
      if (targets.includes('email')) {
        throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
      }
      if (targets.includes('username')) {
        throw new ConflictError('This username is already taken', 'USERNAME_EXISTS');
      }
      throw new ConflictError('An account with these credentials already exists', 'USER_ALREADY_EXISTS');
    }
    throw err;
  }
}

export async function loginUser(
  input: LoginInput,
): Promise<{ user: SafeUser; token: string }> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: { studentProfile: true },
  });

  // Always run cost-12 bcrypt comparison (including OAuth-only users where passwordHash is null)
  // to prevent timing side-channel account enumeration.
  if (!user || !user.isActive || !user.passwordHash) {
    await bcrypt.compare(input.password, DUMMY_PASSWORD_HASH);
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const token = signAccessToken({ sub: user.id, role: user.role as Role });

  return {
    user: toSafeUser(user),
    token,
  };
}

export async function getUserById(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { studentProfile: true },
  });

  if (!user || !user.isActive) {
    throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
  }

  return toSafeUser(user);
}
