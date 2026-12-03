
import { prisma } from '../../lib/prisma.js';

import type {
  CreateExpenseDto,
  UpdateExpenseDto,
  ExpenseFilters
} from './expense.types.js';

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

async function getDraftExpense(expenseId: string) {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId }
  });

  if (!expense) {
    throw new Error('Expense not found');
  }

  if (expense.status !== 'DRAFT') {
    throw new Error(
      'Only draft expenses can be modified'
    );
  }

  return expense;
}

export async function createExpense(
  userId: string,
  data: CreateExpenseDto
) {
  await getApprovedUser(userId);

  return prisma.expense.create({
    data: {
      title: data.title.trim(),
      description: data.description?.trim() || null,
      category: data.category,
      amount: data.amount,
      expenseDate: new Date(data.expenseDate),
      status: 'DRAFT',
      createdById: userId
    }
  });
}

export async function getAllExpenses(
  userId: string,
  filters: ExpenseFilters
) {
  await getApprovedUser(userId);

  const page = Math.max(
    1,
    Number(filters.page) || DEFAULT_PAGE
  );

  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Number(filters.limit) || DEFAULT_LIMIT)
  );

  const skip = (page - 1) * limit;

  const where: any = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.search?.trim()) {
    where.OR = [
      {
        title: {
          contains: filters.search.trim(),
          mode: 'insensitive'
        }
      },
      {
        description: {
          contains: filters.search.trim(),
          mode: 'insensitive'
        }
      }
    ];
  }

  if (filters.startDate || filters.endDate) {
    where.expenseDate = {};

    if (filters.startDate) {
      where.expenseDate.gte =
        new Date(filters.startDate);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      where.expenseDate.lte = endDate;
    }
  }

  const [expenses, total] = await prisma.$transaction([
    prisma.expense.findMany({
      where,
      orderBy: {
        expenseDate: 'desc'
      },
      skip,
      take: limit
    }),
    prisma.expense.count({ where })
  ]);

  return {
    expenses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getExpenseById(
  userId: string,
  expenseId: string
) {
  await getApprovedUser(userId);

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId }
  });

  if (!expense) {
    throw new Error('Expense not found');
  }

  return expense;
}

export async function updateExpense(
  userId: string,
  expenseId: string,
  data: UpdateExpenseDto
) {
  await getApprovedUser(userId);
  await getDraftExpense(expenseId);

  return prisma.expense.update({
    where: { id: expenseId },
    data: {
      ...(data.title !== undefined && {
        title: data.title.trim()
      }),
      ...(data.description !== undefined && {
        description: data.description.trim() || null
      }),
      ...(data.category !== undefined && {
        category: data.category
      }),
      ...(data.amount !== undefined && {
        amount: data.amount
      }),
      ...(data.expenseDate !== undefined && {
        expenseDate: new Date(data.expenseDate)
      })
    }
  });
}

export async function approveExpense(
  userId: string,
  expenseId: string
) {
  await requireSuperAdmin(userId);

  const expense = await getDraftExpense(expenseId);

  return prisma.expense.update({
    where: { id: expense.id },
    data: {
      status: 'APPROVED'
    }
  });
}

export async function rejectExpense(
  userId: string,
  expenseId: string
) {
  await requireSuperAdmin(userId);

  const expense = await getDraftExpense(expenseId);

  return prisma.expense.update({
    where: { id: expense.id },
    data: {
      status: 'REJECTED'
    }
  });
}

export async function deleteExpense(
  userId: string,
  expenseId: string
) {
  await getApprovedUser(userId);

  const expense = await getDraftExpense(expenseId);

  return prisma.expense.delete({
    where: { id: expense.id }
  });
}

export async function getExpenseSummary(
  userId: string
) {
  await getApprovedUser(userId);

  const [
    totalApproved,
    totalPending,
    totalRejected,
    approvedAggregate,
    categoryBreakdown
  ] = await Promise.all([
    prisma.expense.count({
      where: { status: 'APPROVED' }
    }),

    prisma.expense.count({
      where: { status: 'DRAFT' }
    }),

    prisma.expense.count({
      where: { status: 'REJECTED' }
    }),

    prisma.expense.aggregate({
      where: { status: 'APPROVED' },
      _sum: { amount: true },
      _count: { id: true }
    }),

    prisma.expense.groupBy({
      by: ['category'],
      where: { status: 'APPROVED' },
      _sum: { amount: true },
      _count: { id: true },
      orderBy: {
        _sum: {
          amount: 'desc'
        }
      }
    })
  ]);

  return {
    totalApproved,
    totalPending,
    totalRejected,
    approvedExpenseAmount:
      approvedAggregate._sum.amount ?? 0,
    approvedExpenseCount:
      approvedAggregate._count.id,
    categoryBreakdown
  };
}

export async function getExpenseCategories(
  userId: string
) {
  await getApprovedUser(userId);

  return [
  'FEED',
  'MEDICINE',
  'VETERINARY',
  'BREEDING',
  'SALARY',
  'UTILITIES',
  'LABOUR',
  'TRANSPORTATION',
  'AGRICULTURE',
  'CLEANING',
  'ADMINISTRATION',
  'EQUIPMENT',
  'MAINTENANCE',
  'OTHER'
  ];
}
