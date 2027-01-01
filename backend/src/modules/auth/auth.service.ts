import { lockIdentity, failAttempt } from './attempts';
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
    include: { role: true, customer: { select: { status: true, id: true } } },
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

export function session(user: SessionUser) {
  return { token: signToken(user), tokenType: 'Bearer', expiresIn: config.jwt.expiresIn, user };
}

export async function login({ email, password }: LoginInput) {
  const user = await loadSessionUser({ email });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.passwordHash) throw AppError.unauthorized('Invalid email or password');
  if (user.status !== 'ACTIVE' || (user.customer?.status && user.customer.status !== 'ACTIVE'))
    throw AppError.forbidden('This account is not active');
  const identity = user.phone ?? user.email;
  const error = await prisma.$transaction(async (tx) => {
    const state = await lockIdentity(tx, identity);
    if (!valid) return failAttempt(tx, state, AppError.unauthorized('Invalid email or password'));
    await tx.verification.update({ where: { identity }, data: { failures: 0, lockedUntil: null } });
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return null;
  });
  if (error) throw error;
  return session(toSessionUser(user));
}

export async function getCurrentUser(userId: string): Promise<SessionUser> {
  const user = await loadSessionUser({ id: userId });
  if (!user || user.status !== 'ACTIVE' || (user.customer && user.customer.status !== 'ACTIVE'))
    throw AppError.unauthorized('Session is no longer valid');
  return toSessionUser(user);
}
