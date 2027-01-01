import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

/** Profile summary of the logged-in customer. */
export async function getOwnProfile(customerId: string | null | undefined) {
  if (!customerId) throw AppError.notFound('No customer profile is linked to this user');
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: {
      id: true,
      customerNumber: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      alternatePhone: true,
      addressLine1: true,
      postalCode: true,
      serviceRequests: {
        where: { type: 'SIM_REPLACEMENT' },
        orderBy: { createdAt: 'desc' },
        select: { requestNumber: true, status: true, connectionId: true },
      },
      city: true,
      state: true,
      kycVerified: true,
      status: true,
      accounts: {
        select: {
          id: true,
          accountNumber: true,
          type: true,
          connections: {
            select: { id: true, msisdn: true, type: true, status: true, nickname: true },
          },
        },
      },
    },
  });
  if (!customer) throw AppError.notFound('Customer not found');
  return customer;
}
