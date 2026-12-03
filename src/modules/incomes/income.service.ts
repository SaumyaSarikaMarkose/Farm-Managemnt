import {
  Prisma,
  IncomeCategory,
  RecordStatus
} from '../../generated/prisma/client.js';

import { prisma } from '../../lib/prisma.js';

import type {
  CreateIncomeDto,
  UpdateIncomeDto,
  IncomeFilters
} from './income.types.js';

import {
  validateCreateIncome,
  validateUpdateIncome
} from './income.validation.js';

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
    throw new Error('Only SuperAdmin can perform this action');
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
    throw new Error('Approved member not found');
  }

  return partner;
}

function getPagination(filters: IncomeFilters) {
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

function buildIncomeWhere(filters: IncomeFilters) {
  const where: Prisma.IncomeWhereInput = {};

  if (filters.partnerId) {
    where.partnerId = filters.partnerId;
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.startDate || filters.endDate) {
    where.incomeDate = {};

    if (filters.startDate) {
      where.incomeDate.gte = new Date(filters.startDate);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      where.incomeDate.lte = endDate;
    }
  }

  return where;
}

// CREATE INCOME
export async function createIncome(
  userId: string,
  data: CreateIncomeDto
) {
  const user = await getApprovedUser(userId);

  validateCreateIncome(data);

  let partnerId: string;

  if (user.isSuperAdmin) {
    // SuperAdmin can record income for another member.
    partnerId = data.partnerId || userId;
  } else {
    if (data.partnerId && data.partnerId !== userId) {
      throw new Error(
        'You can only record income for yourself'
      );
    }

    partnerId = userId;
  }

  if (partnerId !== userId) {
    await getApprovedPartner(partnerId);
  }

  return prisma.income.create({
    data: {
      partnerId,
      recordedById: userId,
      category: data.category,
      amount: data.amount,
      incomeDate: new Date(data.incomeDate),
      description: data.description?.trim() || null,
      reference: data.reference?.trim() || null,
      status: RecordStatus.DRAFT
    },
    include: {
      partner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      recordedBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  });
}

// GET ALL INCOMES
export async function getAllIncomes(
  userId: string,
  filters: IncomeFilters
) {
  const user = await getApprovedUser(userId);

  const { page, limit, skip } = getPagination(filters);

  const where: Prisma.IncomeWhereInput = {
    ...buildIncomeWhere(filters)
  };

  if (!user.isSuperAdmin) {
    where.partnerId = userId;
  }

  const [incomes, total] = await prisma.$transaction([
    prisma.income.findMany({
      where,
      include: {
        partner: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        recordedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        incomeDate: 'desc'
      },
      skip,
      take: limit
    }),

    prisma.income.count({ where })
  ]);

  return {
    incomes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

// GET INCOME BY ID
export async function getIncomeById(
  userId: string,
  incomeId: string
) {
  const user = await getApprovedUser(userId);

  const income = await prisma.income.findUnique({
    where: { id: incomeId },
    include: {
      partner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      recordedBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  });

  if (!income) {
    throw new Error('Income record not found');
  }

  if (!user.isSuperAdmin && income.partnerId !== userId) {
    throw new Error('You can only view your own income records');
  }

  return income;
}

// UPDATE INCOME
export async function updateIncome(
  userId: string,
  incomeId: string,
  data: UpdateIncomeDto
) {
  const user = await getApprovedUser(userId);

  validateUpdateIncome(data);

  const income = await prisma.income.findUnique({
    where: { id: incomeId }
  });

  if (!income) {
    throw new Error('Income record not found');
  }

  if (!user.isSuperAdmin && income.partnerId !== userId) {
    throw new Error('You can only update your own income records');
  }

  if (income.status !== 'DRAFT') {
    throw new Error('Only draft income records can be edited');
  }

  return prisma.income.update({
    where: { id: incomeId },
    data: {
      ...(data.category !== undefined && {
        category: data.category
      }),
      ...(data.amount !== undefined && {
        amount: data.amount
      }),
      ...(data.incomeDate !== undefined && {
        incomeDate: new Date(data.incomeDate)
      }),
      ...(data.description !== undefined && {
        description: data.description.trim() || null
      }),
      ...(data.reference !== undefined && {
        reference: data.reference.trim() || null
      })
    }
  });
}

// APPROVE INCOME
export async function approveIncome(
  userId: string,
  incomeId: string
) {
  await requireSuperAdmin(userId);

  const income = await prisma.income.findUnique({
    where: { id: incomeId }
  });

  if (!income) {
    throw new Error('Income record not found');
  }

  if (income.status !== 'DRAFT') {
    throw new Error('Only draft income records can be approved');
  }

  return prisma.income.update({
    where: { id: incomeId },
    data: {
      status: RecordStatus.APPROVED
    }
  });
}

// REJECT INCOME
export async function rejectIncome(
  userId: string,
  incomeId: string
) {
  await requireSuperAdmin(userId);

  const income = await prisma.income.findUnique({
    where: { id: incomeId }
  });

  if (!income) {
    throw new Error('Income record not found');
  }

  if (income.status !== 'DRAFT') {
    throw new Error('Only draft income records can be rejected');
  }

  return prisma.income.update({
    where: { id: incomeId },
    data: {
      status: RecordStatus.REJECTED
    }
  });
}

// DELETE INCOME
export async function deleteIncome(
  userId: string,
  incomeId: string
) {
  const user = await getApprovedUser(userId);

  const income = await prisma.income.findUnique({
    where: { id: incomeId }
  });

  if (!income) {
    throw new Error('Income record not found');
  }

  if (!user.isSuperAdmin && income.partnerId !== userId) {
    throw new Error('You can only delete your own income records');
  }

  if (income.status !== 'DRAFT') {
    throw new Error('Only draft income records can be deleted');
  }

  return prisma.income.delete({
    where: { id: incomeId }
  });
}

// INCOME SUMMARY
export async function getIncomeSummary(userId: string) {
  const user = await getApprovedUser(userId);

  const where: Prisma.IncomeWhereInput = {
    status: RecordStatus.APPROVED
  };

  if (!user.isSuperAdmin) {
    where.partnerId = userId;
  }

  const [
    aggregate,
    categoryBreakdown,
    partnerBreakdown
  ] = await Promise.all([
    prisma.income.aggregate({
      where,
      _sum: { amount: true },
      _count: { id: true }
    }),

    prisma.income.groupBy({
      by: ['category'],
      where,
      _sum: { amount: true },
      _count: { id: true }
    }),

    prisma.income.groupBy({
      by: ['partnerId'],
      where,
      _sum: { amount: true },
      _count: { id: true }
    })
  ]);

  return {
    totalRecords: aggregate._count.id,
    totalIncome: aggregate._sum.amount ?? 0,
    categoryBreakdown,
    partnerBreakdown
  };
}

// INCOME CATEGORIES
export function getIncomeCategories() {
  return Object.values(IncomeCategory);
}