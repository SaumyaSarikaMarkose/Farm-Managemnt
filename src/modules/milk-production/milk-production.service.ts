import {prisma} from '../../lib/prisma.js';
import { AppError } from './milk-production.types.js';

import type {
  CreateMilkProductionInput,
  UpdateMilkProductionInput,
  MilkProductionFilters
} from './milk-production.types.js';

function toDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function toNumber(value: unknown): number {
  return Number(value);
}

async function ensureApprovedUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      accountStatus: true,
      isSuperAdmin: true
    }
  });

  if (!user || user.accountStatus !== 'APPROVED') {
    throw new AppError(403, 'Your account is not approved.');
  }

  return user;
}

async function ensureActiveCow(cowId: string) {
  const cow = await prisma.cow.findUnique({
    where: { id: cowId },
    select: {
      id: true,
      tagNumber: true,
      name: true,
      status: true
    }
  });

  if (!cow) {
    throw new AppError(404, 'Cow not found.');
  }

  if (cow.status !== 'ACTIVE') {
    throw new AppError(400, 'Milk production can only be recorded for active cows.');
  }

  return cow;
}

export async function createMilkProduction(
  userId: string,
  input: CreateMilkProductionInput
) {
  await ensureApprovedUser(userId);
  await ensureActiveCow(input.cowId);

  const productionDate = toDate(input.productionDate);

  const existing = await prisma.milkProduction.findUnique({
    where: {
      cowId_productionDate: {
        cowId: input.cowId,
        productionDate
      }
    }
  });

  if (existing) {
    throw new AppError(
      409,
      'Milk production has already been recorded for this cow on this date.'
    );
  }

  const totalMilk = input.morningMilk + input.eveningMilk;

 return prisma.milkProduction.create({
  data: {
    cowId: input.cowId,
    productionDate,
    morningMilk: input.morningMilk,
    eveningMilk: input.eveningMilk,
    totalMilk,
    ...(input.notes !== undefined
      ? { notes: input.notes }
      : {}),
    recordedById: userId
  },
    include: {
      cow: {
        select: {
          id: true,
          tagNumber: true,
          name: true,
          breed: true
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

export async function getAllMilkProductions(
  userId: string,
  filters: MilkProductionFilters
) {
  await ensureApprovedUser(userId);

  const where: {
    cowId?: string;
    productionDate?: {
      gte?: Date;
      lte?: Date;
    };
  } = {};

  if (filters.cowId) {
    where.cowId = filters.cowId;
  }

  if (filters.fromDate || filters.toDate) {
    where.productionDate = {};

    if (filters.fromDate) {
      where.productionDate.gte = toDate(filters.fromDate);
    }

    if (filters.toDate) {
      where.productionDate.lte = toDate(filters.toDate);
    }
  }

  if (
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate
  ) {
    throw new AppError(400, 'From date cannot be later than to date.');
  }

  const skip = (filters.page - 1) * filters.limit;

  const [records, total] = await Promise.all([
    prisma.milkProduction.findMany({
      where,
      include: {
        cow: {
          select: {
            id: true,
            tagNumber: true,
            name: true,
            breed: true
          }
        },
        recordedBy: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { productionDate: 'desc' },
        { createdAt: 'desc' }
      ],
      skip,
      take: filters.limit
    }),

    prisma.milkProduction.count({ where })
  ]);

  return {
    records,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit)
    }
  };
}

export async function getMilkProductionById(
  userId: string,
  id: string
) {
  await ensureApprovedUser(userId);

  const record = await prisma.milkProduction.findUnique({
    where: { id },
    include: {
      cow: true,
      recordedBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  });

  if (!record) {
    throw new AppError(404, 'Milk production record not found.');
  }

  return record;
}

export async function updateMilkProduction(
  userId: string,
  id: string,
  input: UpdateMilkProductionInput
) {
  await ensureApprovedUser(userId);

  const existing = await prisma.milkProduction.findUnique({
    where: { id }
  });

  if (!existing) {
    throw new AppError(404, 'Milk production record not found.');
  }

  const morningMilk = input.morningMilk ?? toNumber(existing.morningMilk);
  const eveningMilk = input.eveningMilk ?? toNumber(existing.eveningMilk);

  if (morningMilk === 0 && eveningMilk === 0) {
    throw new AppError(400, 'At least one milk production amount must be greater than zero.');
  }

  const productionDate = input.productionDate
    ? toDate(input.productionDate)
    : existing.productionDate;

  const duplicate = await prisma.milkProduction.findFirst({
    where: {
      cowId: existing.cowId,
      productionDate,
      id: { not: id }
    },
    select: { id: true }
  });

  if (duplicate) {
    throw new AppError(
      409,
      'Another milk production record already exists for this cow on this date.'
    );
  }

  return prisma.milkProduction.update({
    where: { id },
    data: {
      productionDate,
      morningMilk,
      eveningMilk,
      totalMilk: morningMilk + eveningMilk,
      ...(input.notes !== undefined ? { notes: input.notes } : {})
    },
    include: {
      cow: {
        select: {
          id: true,
          tagNumber: true,
          name: true,
          breed: true
        }
      },
      recordedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });
}

export async function deleteMilkProduction(
  userId: string,
  id: string
) {
  await ensureApprovedUser(userId);

  const existing = await prisma.milkProduction.findUnique({
    where: { id },
    select: { id: true }
  });

  if (!existing) {
    throw new AppError(404, 'Milk production record not found.');
  }

  await prisma.milkProduction.delete({
    where: { id }
  });

  return { message: 'Milk production record deleted successfully.' };
}

export async function getDailyMilkSummary(
  userId: string,
  date: string
) {
  await ensureApprovedUser(userId);

  const productionDate = toDate(date);

  const records = await prisma.milkProduction.findMany({
    where: { productionDate },
    include: {
      cow: {
        select: {
          id: true,
          tagNumber: true,
          name: true,
          breed: true
        }
      }
    },
    orderBy: {
      cow: { tagNumber: 'asc' }
    }
  });

  const summary = records.reduce(
    (result, record) => {
      result.totalMorningMilk += toNumber(record.morningMilk);
      result.totalEveningMilk += toNumber(record.eveningMilk);
      result.totalMilk += toNumber(record.totalMilk);
      return result;
    },
    {
      date,
      totalCows: records.length,
      totalMorningMilk: 0,
      totalEveningMilk: 0,
      totalMilk: 0
    }
  );

  return {
    summary,
    records
  };
}

export async function getMonthlyMilkSummary(
  userId: string,
  year: number,
  month: number
) {
  await ensureApprovedUser(userId);

  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100 ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new AppError(400, 'A valid year and month are required.');
  }

  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 1));

  const records = await prisma.milkProduction.findMany({
    where: {
      productionDate: {
        gte: startDate,
        lt: endDate
      }
    },
    include: {
      cow: {
        select: {
          id: true,
          tagNumber: true,
          name: true
        }
      }
    },
    orderBy: {
      productionDate: 'asc'
    }
  });

  const dailyMap = new Map<string, {
    date: string;
    morningMilk: number;
    eveningMilk: number;
    totalMilk: number;
    cowCount: number;
  }>();

  const cowTotals = new Map<string, {
    cowId: string;
    tagNumber: string;
    name: string | null;
    totalMilk: number;
  }>();

  let totalMorningMilk = 0;
  let totalEveningMilk = 0;
  let totalMilk = 0;

  for (const record of records) {
    const date = record.productionDate.toISOString().slice(0, 10);
    const morning = toNumber(record.morningMilk);
    const evening = toNumber(record.eveningMilk);
    const total = toNumber(record.totalMilk);

    totalMorningMilk += morning;
    totalEveningMilk += evening;
    totalMilk += total;

    const day = dailyMap.get(date) ?? {
      date,
      morningMilk: 0,
      eveningMilk: 0,
      totalMilk: 0,
      cowCount: 0
    };

    day.morningMilk += morning;
    day.eveningMilk += evening;
    day.totalMilk += total;
    day.cowCount += 1;

    dailyMap.set(date, day);

    const cow = cowTotals.get(record.cowId) ?? {
      cowId: record.cowId,
      tagNumber: record.cow.tagNumber,
      name: record.cow.name,
      totalMilk: 0
    };

    cow.totalMilk += total;
    cowTotals.set(record.cowId, cow);
  }

  return {
    summary: {
      year,
      month,
      totalRecords: records.length,
      totalCows: cowTotals.size,
      totalMorningMilk,
      totalEveningMilk,
      totalMilk
    },
    dailyBreakdown: Array.from(dailyMap.values()),
    cowBreakdown: Array.from(cowTotals.values()).sort(
      (a, b) => b.totalMilk - a.totalMilk
    )
  };
}

export async function getCowMilkHistory(
  userId: string,
  cowId: string
) {
  await ensureApprovedUser(userId);

  const cow = await prisma.cow.findUnique({
    where: { id: cowId },
    select: {
      id: true,
      tagNumber: true,
      name: true,
      breed: true
    }
  });

  if (!cow) {
    throw new AppError(404, 'Cow not found.');
  }

  const records = await prisma.milkProduction.findMany({
    where: { cowId },
    orderBy: {
      productionDate: 'desc'
    }
  });

  const summary = records.reduce(
    (result, record) => {
      result.totalMorningMilk += toNumber(record.morningMilk);
      result.totalEveningMilk += toNumber(record.eveningMilk);
      result.totalMilk += toNumber(record.totalMilk);
      return result;
    },
    {
      totalRecords: records.length,
      totalMorningMilk: 0,
      totalEveningMilk: 0,
      totalMilk: 0
    }
  );

  return {
    cow,
    summary,
    records
  };
}