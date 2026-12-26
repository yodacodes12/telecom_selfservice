import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from '../../config/env';
import { ROLE_PERMISSIONS, type Role } from '../../config/permissions';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { LoginInput } from './auth.schemas';

// Used to keep response timing similar whether or not the user exists.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 10);

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  permissions: string[];
  customerId: string | null;
}

async function loadSessionUser(where: { id: string } | { email: string }) {
  return prisma.user.findUnique({
    where,
    include: { role: true, customer: { select: { id: true } } },
  });
}

function toSessionUser(
  user: NonNullable<Awaited<ReturnType<typeof loadSessionUser>>>,
): SessionUser {
  const role = user.role.name as Role;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role,
    permissions: ROLE_PERMISSIONS[role],
    customerId: user.customer?.id ?? null,
  };
}

export function signToken(user: Pick<SessionUser, 'id' | 'email' | 'role' | 'customerId'>): string {
  return jwt.sign(
    { email: user.email, role: user.role, customerId: user.customerId },
    config.jwt.secret,
    {
      subject: user.id,
      algorithm: 'HS256',
      expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'],
    },
  );
}

// Development-only in-memory accounts used ONLY when PostgreSQL is unreachable.
const DEV_FALLBACK_USERS: Array<{ id: string; email: string; fullName: string; role: Role }> = [
  { id: 'user-superadmin-1', email: 'admin@example.com', fullName: 'Vikram Singh', role: 'ADMINISTRATOR' },
  { id: 'user-admin-1', email: 'productadmin@example.com', fullName: 'Priya Sharma', role: 'PRODUCT_ADMIN' },
  { id: 'user-admin-2', email: 'productadmin2@example.com', fullName: 'Rohan Deshmukh', role: 'PRODUCT_ADMIN' },
  { id: 'user-sup-1', email: 'supervisor@example.com', fullName: 'Meera Nair', role: 'SUPERVISOR' },
  { id: 'user-agent-1', email: 'agent1@example.com', fullName: 'Arjun Patel', role: 'AGENT' },
  { id: 'user-cust-1', email: 'customer1@example.com', fullName: 'Aarav Mehta', role: 'CUSTOMER' },
];

function toDevSessionUser(u: (typeof DEV_FALLBACK_USERS)[number]): SessionUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    permissions: ROLE_PERMISSIONS[u.role],
    customerId: u.role === 'CUSTOMER' ? 'c1' : null,
  };
}

function isDbUnavailable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: string; message?: string };
  return (
    e.name === 'PrismaClientInitializationError' ||
    e.code === 'P1001' ||
    e.code === 'P1002' ||
    Boolean(e.message?.includes("Can't reach database server"))
  );
}

/**
 * Password login (development / staff foundation). Customer OTP login,
 * attempt counting and lockout are implemented in a later phase.
 */
export async function login({ email, password }: LoginInput) {
  let user: Awaited<ReturnType<typeof loadSessionUser>>;
  try {
    user = await loadSessionUser({ email });
  } catch (err) {
    if (config.isProduction || !isDbUnavailable(err)) throw err;
    const devUser = DEV_FALLBACK_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const expectedPw = process.env.SEED_DEFAULT_PASSWORD || 'TeleCare@2026';
    if (!devUser || password !== expectedPw)
      throw AppError.unauthorized('Invalid email or password');
    const sessionUser = toDevSessionUser(devUser);
    return {
      token: signToken(sessionUser),
      tokenType: 'Bearer',
      expiresIn: config.jwt.expiresIn,
      user: sessionUser,
    };
  }

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !user.passwordHash || !valid)
    throw AppError.unauthorized('Invalid email or password');
  if (user.status !== 'ACTIVE') throw AppError.forbidden('This account is not active');

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const sessionUser = toSessionUser(user);
  return {
    token: signToken(sessionUser),
    tokenType: 'Bearer',
    expiresIn: config.jwt.expiresIn,
    user: sessionUser,
  };
}

export async function getCurrentUser(userId: string): Promise<SessionUser> {
  try {
    const user = await loadSessionUser({ id: userId });
    if (!user || user.status !== 'ACTIVE') throw AppError.unauthorized('Session is no longer valid');
    return toSessionUser(user);
  } catch (err) {
    if (config.isProduction || !isDbUnavailable(err)) throw err;
    const devUser = DEV_FALLBACK_USERS.find((u) => u.id === userId);
    if (!devUser) throw AppError.unauthorized('Session is no longer valid');
    return toDevSessionUser(devUser);
  }
}
