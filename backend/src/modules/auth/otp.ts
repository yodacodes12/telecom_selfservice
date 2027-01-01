import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { config } from '../../config/env';
import { integrations } from '../../integrations';
import { AppError } from '../../utils/AppError';
import { lockIdentity, failAttempt, policy } from './attempts';
import { getCurrentUser, session } from './auth.service';

const mobile = z
  .string()
  .trim()
  .max(24)
  .transform((v) => v.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^(?:\+91)?[6-9]\d{9}$/))
  .transform((v) => '+91' + v.slice(-10));
export const names = {
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
};
const register = z
  .object({
    purpose: z.literal('register'),
    phone: mobile,
    ...names,
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    type: z.enum(['PREPAID', 'POSTPAID']),
  })
  .strict();
const link = z
  .object({
    purpose: z.literal('link'),
    phone: mobile,
    accountId: z.uuid(),
    nickname: z.string().trim().max(40).optional(),
  })
  .strict();
export const publicRequest = z.union([
  z.object({ phone: mobile, purpose: z.literal('login').default('login') }).strict(),
  register,
  z.object({ purpose: z.literal('lost'), phone: mobile, alternate: mobile }).strict(),
]);
export const accountRequest = z.discriminatedUnion('purpose', [
  link,
  z.object({ purpose: z.literal('alternate'), phone: mobile }).strict(),
  z.object({ purpose: z.literal('sim'), connectionId: z.uuid() }).strict(),
]);
export const proof = z
  .object({
    challengeId: z.uuid(),
    code: z.string().regex(/^\d{6}$/),
    primaryCode: z
      .string()
      .regex(/^\d{6}$/)
      .optional(),
  })
  .strict();
type Input = z.infer<typeof publicRequest> | z.infer<typeof accountRequest>;
type Tx = Prisma.TransactionClient;
const generate = () => String(randomInt(1000000)).padStart(6, '0');
const digest = (id: string, code: string, primary = '') =>
  createHmac('sha256', config.jwt.secret).update([id, code, primary].join(':')).digest('hex');
const invalid = () => AppError.badRequest('Code expired or already used. Request a new code.');
const identifier = (prefix: string) => prefix + '-' + randomUUID().slice(0, 12).toUpperCase();

async function customer(tx: Tx, id: string) {
  const c = await tx.customer.findFirst({
    where: { id, status: 'ACTIVE', user: { status: 'ACTIVE', role: { name: 'CUSTOMER' } } },
  });
  if (!c?.userId) throw AppError.forbidden('Customer account unavailable');
  return { ...c, userId: c.userId };
}
async function unused(tx: Tx, phone: string) {
  if (
    (await tx.connection.findUnique({ where: { msisdn: phone } })) ||
    (await tx.user.findUnique({ where: { phone } }))
  )
    throw AppError.conflict('This mobile number is already linked to an account.');
}
async function simLine(tx: Tx, customerId: string, id: string, alternate: string | null) {
  const line = await tx.connection.findFirst({ where: { id, account: { customerId } } });
  if (!line || line.status === 'TERMINATED') throw AppError.notFound('Connection not found');
  if (!alternate || line.msisdn === alternate)
    throw AppError.badRequest('Verify a different alternate contact first.');
  if (
    await tx.serviceRequest.findFirst({
      where: {
        connectionId: id,
        type: 'SIM_REPLACEMENT',
        status: { in: ['OPEN', 'IN_PROGRESS', 'ON_HOLD'] },
      },
    })
  )
    throw AppError.conflict('A SIM replacement request is already open for this number.');
  return alternate;
}

async function lostLine(tx: Tx, phone: string, alternate: string) {
  const line = await tx.connection.findUnique({
    where: { msisdn: phone },
    include: { account: { include: { customer: true } } },
  });
  const owner = line?.account.customer;
  if (!line || !owner || owner.phone !== phone || owner.alternatePhone !== alternate)
    throw AppError.badRequest('Check your primary and verified alternate numbers.');
  await customer(tx, owner.id);
  await simLine(tx, owner.id, line.id, alternate);
  return { customerId: owner.id, connectionId: line.id };
}

async function deliver(to: string, code: string, purpose: string) {
  const message = {
    to,
    category: 'OTP',
    body: 'TeleCare ' + purpose + ' code: ' + code + '. Do not share this code.',
  };
  if (
    config.isTest ||
    (!config.isProduction && !process.env.SMS_WEBHOOK_URL && process.env.SHOW_DEMO_OTP === 'true')
  ) {
    await integrations.sms.send(message);
    return;
  }
  const url = process.env.SMS_WEBHOOK_URL;
  if (!url?.startsWith('https://') || !process.env.SMS_WEBHOOK_TOKEN)
    throw new Error('SMS unavailable');
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + process.env.SMS_WEBHOOK_TOKEN,
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error('SMS failed');
}

export async function requestCode(input: Input, customerId?: string) {
  // Retire abandoned registration details and old failure counters.
  await prisma.verification.deleteMany({
    where: {
      sentAt: { lt: new Date(Date.now() - 86400000) },
      OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date() } }],
    },
  });
  const challengeId = randomUUID();
  const code = generate();
  const primaryCode = input.purpose === 'alternate' ? generate() : undefined;
  const ttl = policy().otpExpirySeconds;
  const { target, identity, expiresAt } = await prisma.$transaction(async (tx) => {
    const owner = customerId ? await customer(tx, customerId) : null;
    const identity = owner?.phone ?? ('phone' in input ? input.phone : '');
    const row = await lockIdentity(tx, identity);
    let target = identity;
    switch (input.purpose) {
      case 'lost':
        await lostLine(tx, input.phone, input.alternate);
        target = input.alternate;
        break;
      case 'login': {
        const user = await tx.user.findFirst({
          where: {
            phone: identity,
            status: 'ACTIVE',
            role: { name: 'CUSTOMER' },
            customer: { status: 'ACTIVE' },
          },
        });
        if (!user)
          throw AppError.badRequest('Use your registered primary number or create an account.');
        break;
      }
      case 'register':
        await unused(tx, input.phone);
        if (await tx.user.findUnique({ where: { email: input.email } }))
          throw AppError.conflict('This email is already registered.');
        break;
      case 'link':
        if (
          !owner ||
          !(await tx.account.findFirst({ where: { id: input.accountId, customerId: owner.id } }))
        )
          throw AppError.forbidden();
        await unused(tx, input.phone);
        target = input.phone;
        break;
      case 'alternate':
        if (!owner || input.phone === owner.phone)
          throw AppError.badRequest('Choose a different mobile number.');
        target = input.phone;
        break;
      case 'sim':
        if (!owner) throw AppError.forbidden();
        target = await simLine(tx, owner.id, input.connectionId, owner.alternatePhone);
        break;
    }
    if (row.sentAt && row.target === target && row.sentAt.getTime() + 30000 > Date.now())
      throw new AppError(
        429,
        'RESEND_LIMIT',
        'Please wait 30 seconds before requesting another code.',
      );
    const expiresAt = new Date(Date.now() + ttl * 1000);
    await tx.verification.update({
      where: { identity },
      data: {
        challengeId,
        purpose: input.purpose,
        target,
        context: JSON.stringify(input),
        digest: digest(challengeId, code, primaryCode),
        expiresAt,
        sentAt: new Date(),
      },
    });
    return { identity, target, expiresAt };
  });
  try {
    await deliver(target, code, input.purpose);
    if (primaryCode) await deliver(identity, primaryCode, 'confirm alternate contact');
  } catch {
    await prisma.verification.updateMany({
      where: { challengeId },
      data: { challengeId: null, digest: null, context: null, sentAt: null },
    });
    throw new AppError(503, 'SMS_UNAVAILABLE', 'Unable to send the code. Please try again later.');
  }
  return {
    challengeId,
    expiresAt,
    maskedPhone: '••••••' + target.slice(-4),
    delivery: config.env === 'development' && !process.env.SMS_WEBHOOK_URL ? 'terminal' : 'sms',
  };
}

function line(phone: string, nickname: string, type: 'PREPAID' | 'POSTPAID') {
  return {
    msisdn: phone,
    nickname,
    type,
    iccid: '8991' + Array.from({ length: 15 }, () => randomInt(10)).join(''),
    status: 'ACTIVE' as const,
    activatedAt: new Date(),
  };
}

async function complete(
  tx: Tx,
  input: Exclude<Input, { purpose: 'lost' }>,
  identity: string,
  target: string,
  customerId?: string,
) {
  if (input.purpose === 'register') {
    await unused(tx, identity);
    const { firstName, lastName, email, type } = input;
    const user = await tx.user.create({
      data: {
        email,
        phone: identity,
        fullName: firstName + ' ' + lastName,
        role: { connect: { name: 'CUSTOMER' } },
        customer: {
          create: {
            customerNumber: identifier('CUST'),
            firstName,
            lastName,
            email,
            phone: identity,
            accounts: {
              create: {
                accountNumber: identifier('ACC'),
                type,
                connections: { create: line(identity, 'Primary', type) },
              },
            },
          },
        },
        lastLoginAt: new Date(),
      },
    });
    return { loginId: user.id };
  }
  if (input.purpose === 'login') {
    const user = await tx.user.findFirst({
      where: {
        phone: identity,
        status: 'ACTIVE',
        role: { name: 'CUSTOMER' },
        customer: { status: 'ACTIVE' },
      },
    });
    if (!user) throw AppError.forbidden();
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return { loginId: user.id };
  }
  if (!customerId) throw AppError.forbidden();
  const owner = await customer(tx, customerId);
  if (owner.phone !== identity) throw AppError.forbidden();
  if (input.purpose === 'alternate') {
    await tx.customer.update({ where: { id: customerId }, data: { alternatePhone: target } });
    return { message: 'Alternate contact verified.' };
  }
  if (input.purpose === 'link') {
    const account = await tx.account.findFirst({ where: { id: input.accountId, customerId } });
    if (!account) throw AppError.forbidden();
    await unused(tx, target);
    await tx.connection.create({
      data: {
        ...line(target, input.nickname || 'Additional line', account.type),
        accountId: account.id,
      },
    });
    return { message: 'Connection added.' };
  }
  if (target !== (await simLine(tx, customerId, input.connectionId, owner.alternatePhone)))
    throw invalid();
  const request = await tx.serviceRequest.create({
    data: {
      customerId,
      connectionId: input.connectionId,
      requestNumber: identifier('SIM'),
      type: 'SIM_REPLACEMENT',
      description: 'SIM replacement verified via alternate contact ending ' + target.slice(-4),
    },
  });
  return {
    message: 'SIM replacement requested. Reference ' + request.requestNumber,
    requestNumber: request.requestNumber,
  };
}

export async function verifyCode(input: z.infer<typeof proof>, customerId?: string) {
  const result = await prisma.$transaction(async (tx) => {
    const found = await tx.verification.findUnique({ where: { challengeId: input.challengeId } });
    if (!found) throw invalid();
    const row = await lockIdentity(tx, found.identity);
    if (
      row.challengeId !== input.challengeId ||
      !row.expiresAt ||
      row.expiresAt.getTime() <= Date.now() ||
      !row.digest ||
      !row.context ||
      !row.target
    )
      throw invalid();
    const context = JSON.parse(row.context) as Input;
    const personal = ['alternate', 'link', 'sim'].includes(context.purpose);
    if (
      personal !== Boolean(customerId) ||
      (customerId && (await customer(tx, customerId)).phone !== row.identity)
    )
      throw AppError.forbidden();
    if (
      !timingSafeEqual(
        Buffer.from(row.digest),
        Buffer.from(digest(input.challengeId, input.code, input.primaryCode)),
      )
    ) {
      return {
        error: await failAttempt(tx, row, new AppError(400, 'INVALID_OTP', 'Incorrect code')),
      };
    }
    // Lost SIM proof authorizes only a replacement request, never a login.
    const lost = context.purpose === 'lost' ? await lostLine(tx, row.identity, row.target) : null;
    const ownerId = lost?.customerId ?? customerId;
    const data = await complete(
      tx,
      context.purpose === 'lost' ? { purpose: 'sim', connectionId: lost!.connectionId } : context,
      row.identity,
      row.target,
      ownerId,
    );
    await tx.verification.delete({ where: { identity: row.identity } });
    await tx.auditLog.create({
      data: {
        action: 'OTP_' + context.purpose.toUpperCase(),
        entityType: 'Customer',
        entityId: ownerId,
        actorId: 'loginId' in data ? data.loginId : (await customer(tx, ownerId!)).userId,
      },
    });
    return { data };
  });
  if (result.error) throw result.error;
  if (result.data && 'loginId' in result.data && result.data.loginId)
    return session(await getCurrentUser(result.data.loginId));
  return result.data;
}
