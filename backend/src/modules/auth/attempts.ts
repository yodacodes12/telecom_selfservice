import type { Prisma, Verification } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { liveStore } from '../admin/admin.store';
export const policy = () => liveStore.settings;
const locked = (until: Date) =>
  new AppError(
    429,
    'ACCOUNT_LOCKED',
    'Too many attempts. Try again in ' +
      Math.ceil((until.getTime() - Date.now()) / 60000) +
      ' minutes.',
    { lockedUntil: until },
  );

// All issuers and verifiers serialize on this row, including password login.
export async function lockIdentity(tx: Prisma.TransactionClient, identity: string) {
  // A concurrent transaction may delete the row (a completed challenge) while this one
  // waits for the lock. The lock then returns nothing, so recreate the row and lock again.
  let row: Verification | null = null;
  for (let attempt = 0; attempt < 3 && !row; attempt++) {
    await tx.verification.createMany({ data: [{ identity }], skipDuplicates: true });
    const rows = await tx.$queryRaw<{ identity: string }[]>`
      SELECT identity FROM verifications WHERE identity = ${identity} FOR UPDATE`;
    if (rows.length) row = await tx.verification.findUnique({ where: { identity } });
  }
  if (!row) throw new AppError(409, 'VERIFICATION_BUSY', 'Please try again.');
  if (!row.lockedUntil) return row;
  if (row.lockedUntil.getTime() > Date.now()) throw locked(row.lockedUntil);
  return tx.verification.update({ where: { identity }, data: { lockedUntil: null, failures: 0 } });
}

// Return the error so that the caller commits the failed attempt before throwing.
export async function failAttempt(
  tx: Prisma.TransactionClient,
  row: Verification,
  error: AppError,
) {
  const failures = row.failures + 1;
  const remaining = policy().maxFailedLoginAttempts - failures;
  const lockedUntil = remaining <= 0 ? new Date(Date.now() + 900000) : null;
  await tx.verification.update({
    where: { identity: row.identity },
    data: {
      failures,
      lockedUntil,
      ...(lockedUntil ? { digest: null, challengeId: null, context: null } : {}),
    },
  });
  if (lockedUntil) return locked(lockedUntil);
  return error.code === 'INVALID_OTP'
    ? new AppError(400, error.code, 'Incorrect code. Attempts remaining: ' + remaining)
    : error;
}
