
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

import type {
  CreatePaymentDto,
  UpdatePaymentDto,
  PaymentFilters
} from './payment.types.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

async function getApprovedUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      accountStatus: true,
      isSuperAdmin: true
    }
  });

  if (!user) {
    throw new Error('User not found');
  }

  if (user.accountStatus !== 'APPROVED') {
    throw new Error('Your account is not approved');
  }

  return user;
}

async function requireSuperAdmin(userId: string) {
  const user = await getApprovedUser(userId);

  if (!user.isSuperAdmin) {
    throw new Error(
      'Only SuperAdmin can perform this action'
    );
  }

  return user;
}

async function getApprovedPartner(partnerId: string) {
  const partner = await prisma.user.findUnique({
    where: { id: partnerId },
    select: {
      id: true,
      accountStatus: true,
      isSuperAdmin: true
    }
  });

  if (
    !partner ||
    partner.accountStatus !== 'APPROVED' ||
    partner.isSuperAdmin
  ) {
    throw new Error('Approved partner not found');
  }

  return partner;
}

function getPagination(filters: PaymentFilters) {
  const page = Math.max(
    1,
    Number(filters.page) || DEFAULT_PAGE
  );

  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Number(filters.limit) || DEFAULT_LIMIT)
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

function buildPaymentWhere(filters: PaymentFilters) {
  const where: Prisma.ExpensePaymentWhereInput = {};

  if (filters.expenseId) {
    where.expenseId = filters.expenseId;
  }

  if (filters.partnerId) {
    where.partnerId = filters.partnerId;
  }

  if (filters.paymentMethod) {
    where.paymentMethod = filters.paymentMethod;
  }

  if (filters.startDate || filters.endDate) {
    where.paymentDate = {};

    if (filters.startDate) {
      where.paymentDate.gte = new Date(filters.startDate);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      where.paymentDate.lte = endDate;
    }
  }

  return where;
}

export async function createPayment(
  userId: string,
  expenseId: string,
  data: CreatePaymentDto
) {
  const user = await getApprovedUser(userId);

  // Determine who actually paid.
  let partnerId: string;

  if (user.isSuperAdmin) {
    // SuperAdmin can select another member.
    // If omitted, payment belongs to SuperAdmin.
    partnerId = data.partnerId || userId;
  } else {
    // Normal members can only record their own payments.
    if (data.partnerId && data.partnerId !== userId) {
      throw new Error(
        'You can only record payments on your own behalf'
      );
    }

    partnerId = userId;
  }

  // Validate the member receiving payment attribution.
  if (partnerId !== userId) {
    await getApprovedPartner(partnerId);
  }

  return prisma.$transaction(
    async (tx) => {
      const expense = await tx.expense.findUnique({
        where: { id: expenseId }
      });

      if (!expense) {
        throw new Error('Expense not found');
      }

      if (expense.status !== 'APPROVED') {
        throw new Error(
          'Payments can only be recorded for approved expenses'
        );
      }

      const aggregate = await tx.expensePayment.aggregate({
        where: { expenseId },
        _sum: { amount: true }
      });

      const paidAmount = Number(
        aggregate._sum.amount ?? 0
      );

      const expenseAmount = Number(expense.amount);
      const outstanding = expenseAmount - paidAmount;

      if (data.amount > outstanding + 0.000001) {
        throw new Error(
          `Payment exceeds outstanding balance of ${outstanding.toFixed(2)}`
        );
      }

      return tx.expensePayment.create({
        data: {
          expenseId,
          partnerId,
          amount: data.amount,
          paymentDate: new Date(data.paymentDate),
          paymentMethod: data.paymentMethod.trim(),
          reference: data.reference?.trim() || null,
          recordedById: userId
        }
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}


export async function getExpensePayments(
  userId: string,
  expenseId: string
) {
  await getApprovedUser(userId);

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    select: { id: true }
  });

  if (!expense) {
    throw new Error('Expense not found');
  }

  return prisma.expensePayment.findMany({
    where: { expenseId },
    orderBy: { paymentDate: 'desc' }
  });
}

export async function getAllPayments(
  userId: string,
  filters: PaymentFilters
) {
  const user = await getApprovedUser(userId);

  const { page, limit, skip } = getPagination(filters);

  const where: Prisma.ExpensePaymentWhereInput = {
    ...buildPaymentWhere(filters)
  };

  // Normal members can only view their own payments.
  if (!user.isSuperAdmin) {
    where.partnerId = userId;
  }

  const [payments, total] = await prisma.$transaction([
    prisma.expensePayment.findMany({
      where,
      orderBy: {
        paymentDate: 'desc'
      },
      skip,
      take: limit
    }),

    prisma.expensePayment.count({ where })
  ]);

  return {
    payments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}


export async function getPaymentById(
  userId: string,
  paymentId: string
) {
  await getApprovedUser(userId);

  const payment = await prisma.expensePayment.findUnique({
    where: { id: paymentId }
  });

  if (!payment) {
    throw new Error('Payment not found');
  }

  return payment;
}

export async function updatePayment(
  userId: string,
  paymentId: string,
  data: UpdatePaymentDto
) {
  await requireSuperAdmin(userId);

  return prisma.$transaction(
    async (tx) => {
      const payment = await tx.expensePayment.findUnique({
        where: { id: paymentId }
      });

      if (!payment) {
        throw new Error('Payment not found');
      }

      const expense = await tx.expense.findUnique({
        where: { id: payment.expenseId }
      });

      if (!expense || expense.status !== 'APPROVED') {
        throw new Error(
          'Payment must belong to an approved expense'
        );
      }

      if (data.amount !== undefined) {
        const aggregate = await tx.expensePayment.aggregate({
          where: {
            expenseId: payment.expenseId,
            id: { not: paymentId }
          },
          _sum: { amount: true }
        });

        const otherPayments = Number(
          aggregate._sum.amount ?? 0
        );

        const outstanding =
          Number(expense.amount) - otherPayments;

        if (data.amount > outstanding + 0.000001) {
          throw new Error(
            `Payment exceeds outstanding balance of ${outstanding.toFixed(2)}`
          );
        }
      }

      return tx.expensePayment.update({
        where: { id: paymentId },
        data: {
          ...(data.amount !== undefined && {
            amount: data.amount
          }),
          ...(data.paymentDate !== undefined && {
            paymentDate: new Date(data.paymentDate)
          }),
          ...(data.paymentMethod !== undefined && {
            paymentMethod: data.paymentMethod.trim()
          }),
          ...(data.reference !== undefined && {
            reference: data.reference.trim() || null
          })
        }
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

export async function deletePayment(
  userId: string,
  paymentId: string
) {
  await requireSuperAdmin(userId);

  const payment = await prisma.expensePayment.findUnique({
    where: { id: paymentId },
    select: { id: true }
  });

  if (!payment) {
    throw new Error('Payment not found');
  }

  return prisma.expensePayment.delete({
    where: { id: paymentId }
  });
}
export async function getPaymentSummary(userId: string) {
  const user = await getApprovedUser(userId);

  const where: Prisma.ExpensePaymentWhereInput = {};

  if (!user.isSuperAdmin) {
    where.partnerId = userId;
  }

  const [
    aggregate,
    partnerBreakdown,
    expenseBreakdown
  ] = await Promise.all([
    prisma.expensePayment.aggregate({
      where,
      _sum: { amount: true },
      _count: { id: true }
    }),

    prisma.expensePayment.groupBy({
      by: ['partnerId'],
      where,
      _sum: { amount: true },
      _count: { id: true }
    }),

    prisma.expensePayment.groupBy({
      by: ['expenseId'],
      where,
      _sum: { amount: true },
      _count: { id: true }
    })
  ]);

  return {
    totalPayments: aggregate._count.id,
    totalPaidAmount: aggregate._sum.amount ?? 0,
    partnerBreakdown,
    expenseBreakdown
  };
}
export async function getPartnerPaymentSummary(
  userId: string,
  partnerId: string
) {
  const user = await getApprovedUser(userId);

  if (!user.isSuperAdmin && userId !== partnerId) {
    throw new Error(
      'You can only view your own payment summary'
    );
  }

  await getApprovedPartner(partnerId);

  const [aggregate, payments] = await Promise.all([
    prisma.expensePayment.aggregate({
      where: { partnerId },
      _sum: { amount: true },
      _count: { id: true }
    }),

    prisma.expensePayment.findMany({
      where: { partnerId },
      orderBy: { paymentDate: 'desc' }
    })
  ]);

  return {
    partnerId,
    totalPayments: aggregate._count.id,
    totalPaidAmount: aggregate._sum.amount ?? 0,
    payments
  };
}
