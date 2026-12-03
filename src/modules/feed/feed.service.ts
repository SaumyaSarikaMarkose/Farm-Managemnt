import {prisma} from '../../lib/prisma.js';
import { FeedError } from './feed.validation.js';
import {
  getPagination,
  parseDate,
  requireNonNegativeNumber,
  requirePositiveNumber,
  requireString
} from './feed.validation.js';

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
    throw new FeedError('Your account is not approved to manage feed records', 403);
  }

  return user;
}

// --------------------------------------------------
// FEED ITEMS
// --------------------------------------------------

export async function createFeedItem(
  userId: string,
  data: any
) {
  await ensureApprovedUser(userId);

  const name = requireString(data.name, 'Feed name');
  const unit = requireString(data.unit, 'Unit');

  const reorderLevel =
    data.reorderLevel === undefined
      ? 0
      : requireNonNegativeNumber(data.reorderLevel, 'Reorder level');

  const existing = await prisma.feedItem.findUnique({
    where: { name }
  });

  if (existing) {
    throw new FeedError('A feed item with this name already exists', 409);
  }

  return prisma.feedItem.create({
    data: {
      name,
      description: data.description?.trim() || null,
      unit,
      reorderLevel,
      createdById: userId
    }
  });
}

export async function getFeedItems(
  userId: string,
  query: any
) {
  await ensureApprovedUser(userId);

  const { page, limit, skip } = getPagination(query);

  const search = typeof query.search === 'string'
    ? query.search.trim()
    : '';

  const where: any = {
    ...(query.includeInactive === 'true' ? {} : { isActive: true }),
    ...(search
      ? {
          name: {
            contains: search,
            mode: 'insensitive'
          }
        }
      : {})
  };

  const [items, total] = await prisma.$transaction([
    prisma.feedItem.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: 'asc' }
    }),
    prisma.feedItem.count({ where })
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getFeedItemById(
  userId: string,
  feedItemId: string
) {
  await ensureApprovedUser(userId);

  const item = await prisma.feedItem.findUnique({
    where: { id: feedItemId },
    include: {
      _count: {
        select: {
          purchases: true,
          consumptions: true
        }
      }
    }
  });

  if (!item) {
    throw new FeedError('Feed item not found', 404);
  }

  return item;
}

export async function updateFeedItem(
  userId: string,
  feedItemId: string,
  data: any
) {
  await ensureApprovedUser(userId);

  const existing = await prisma.feedItem.findUnique({
    where: { id: feedItemId }
  });

  if (!existing) {
    throw new FeedError('Feed item not found', 404);
  }

  const updateData: any = {};

  if (data.name !== undefined) {
    updateData.name = requireString(data.name, 'Feed name');
  }

  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }

  if (data.unit !== undefined) {
    updateData.unit = requireString(data.unit, 'Unit');
  }

  if (data.reorderLevel !== undefined) {
    updateData.reorderLevel = requireNonNegativeNumber(
      data.reorderLevel,
      'Reorder level'
    );
  }

  if (data.isActive !== undefined) {
    if (typeof data.isActive !== 'boolean') {
      throw new FeedError('isActive must be true or false');
    }

    updateData.isActive = data.isActive;
  }

  if (updateData.name) {
    const duplicate = await prisma.feedItem.findFirst({
      where: {
        name: updateData.name,
        NOT: { id: feedItemId }
      }
    });

    if (duplicate) {
      throw new FeedError('Another feed item already uses this name', 409);
    }
  }

  return prisma.feedItem.update({
    where: { id: feedItemId },
    data: updateData
  });
}

// --------------------------------------------------
// STOCK
// --------------------------------------------------

// export async function getFeedStock(userId: string) {
//   await ensureApprovedUser(userId);

//   const items = await prisma.feedItem.findMany({
//     where: { isActive: true },
//     select: {
//       id: true,
//       name: true,
//       unit: true,
//       currentStock: true,
//       reorderLevel: true,
//       updatedAt: true
//     },
//     orderBy: { name: 'asc' }
//   });

//   return items.map((item) => ({
//     ...item,
//     isLowStock: Number(item.currentStock) <= Number(item.reorderLevel)
//   }));
// }

export async function getFeedStock(userId: string) {
  await ensureApprovedUser(userId);

  const [items, purchaseTotals, consumptionTotals] =
    await Promise.all([
      prisma.feedItem.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          unit: true,
          currentStock: true,
          reorderLevel: true,
          updatedAt: true
        },
        orderBy: { name: 'asc' }
      }),

      prisma.feedPurchase.groupBy({
        by: ['feedItemId'],
        _sum: {
          quantity: true,
          totalCost: true
        }
      }),

      prisma.feedConsumption.groupBy({
        by: ['feedItemId'],
        _sum: {
          quantity: true
        }
      })
    ]);

  const purchaseMap = new Map(
    purchaseTotals.map(p => [
      p.feedItemId,
      {
        quantity: Number(p._sum.quantity ?? 0),
        totalCost: Number(p._sum.totalCost ?? 0)
      }
    ])
  );

  const consumptionMap = new Map(
    consumptionTotals.map(c => [
      c.feedItemId,
      Number(c._sum.quantity ?? 0)
    ])
  );

  return items.map(item => {
    const purchase = purchaseMap.get(item.id);

    const purchasedQuantity = purchase?.quantity ?? 0;
    const totalPurchaseCost = purchase?.totalCost ?? 0;
    const consumedQuantity = consumptionMap.get(item.id) ?? 0;

    const currentStock = Number(item.currentStock);

    const averagePurchasePrice =
      purchasedQuantity > 0
        ? totalPurchaseCost / purchasedQuantity
        : 0;

    return {
      ...item,

      purchasedQuantity,
      consumedQuantity,
      currentStock,

      totalPurchaseCost,

      averagePurchasePrice: Number(
        averagePurchasePrice.toFixed(2)
      ),

      isLowStock: currentStock <= Number(item.reorderLevel),

      stockPercentage:
        purchasedQuantity > 0
          ? Number(
              ((currentStock / purchasedQuantity) * 100).toFixed(2)
            )
          : 0
    };
  });
}

export async function getLowStockItems(userId: string) {
  await ensureApprovedUser(userId);

  const items = await prisma.feedItem.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  });

  return items
    .filter(
      (item) =>
        Number(item.currentStock) <= Number(item.reorderLevel)
    )
    .map((item) => ({
      ...item,
      shortage: Math.max(
        0,
        Number(item.reorderLevel) - Number(item.currentStock)
      )
    }));
}

// --------------------------------------------------
// FEED SUMMARY
// --------------------------------------------------

export async function getFeedSummary(
  userId: string,
  query: any
) {
  await ensureApprovedUser(userId);

  const now = new Date();
  const year = Number(query.year) || now.getFullYear();
  const month = Number(query.month) || now.getMonth() + 1;

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new FeedError('Please provide a valid year and month');
  }

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const [
    feedItems,
    purchaseAggregate,
    consumptionAggregate,
    expenseAggregate,
    purchaseCount,
    consumptionCount
  ] = await Promise.all([
    prisma.feedItem.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        unit: true,
        currentStock: true,
        reorderLevel: true
      }
    }),

    prisma.feedPurchase.aggregate({
      where: {
        purchaseDate: {
          gte: startDate,
          lt: endDate
        }
      },
      _sum: {
        quantity: true,
        totalCost: true
      }
    }),

    prisma.feedConsumption.aggregate({
      where: {
        consumptionDate: {
          gte: startDate,
          lt: endDate
        }
      },
      _sum: {
        quantity: true
      }
    }),

    prisma.feedExpense.aggregate({
      where: {
        expenseDate: {
          gte: startDate,
          lt: endDate
        }
      },
      _sum: {
        amount: true
      }
    }),

    prisma.feedPurchase.count({
      where: {
        purchaseDate: {
          gte: startDate,
          lt: endDate
        }
      }
    }),

    prisma.feedConsumption.count({
      where: {
        consumptionDate: {
          gte: startDate,
          lt: endDate
        }
      }
    })
  ]);

  const lowStockItems = feedItems.filter(
    (item) => Number(item.currentStock) <= Number(item.reorderLevel)
  );

  return {
    period: {
      year,
      month
    },
    totals: {
      activeFeedItems: feedItems.length,
      lowStockItems: lowStockItems.length,
      purchaseCount,
      consumptionCount,
      purchasedQuantity: Number(purchaseAggregate._sum.quantity ?? 0),
      purchaseCost: Number(purchaseAggregate._sum.totalCost ?? 0),
      consumedQuantity: Number(consumptionAggregate._sum.quantity ?? 0),
      otherFeedExpenses: Number(expenseAggregate._sum.amount ?? 0)
    },
    lowStockItems,
    stock: feedItems
  };
}

// --------------------------------------------------
// FEED EXPENSES
// --------------------------------------------------

export async function createFeedExpense(
  userId: string,
  data: any
) {
  await ensureApprovedUser(userId);

  const title = requireString(data.title, 'Expense title');
  const amount = requirePositiveNumber(data.amount, 'Amount');

  return prisma.feedExpense.create({
    data: {
      title,
      description: data.description?.trim() || null,
      amount,
      expenseDate: parseDate(data.expenseDate, 'Expense date', true),
      category: data.category?.trim() || 'OTHER',
      recordedById: userId
    },
    include: {
      recordedBy: {
        select: { id: true }
      }
    }
  });
}

export async function getFeedExpenses(
  userId: string,
  query: any
) {
  await ensureApprovedUser(userId);

  const { page, limit, skip } = getPagination(query);

  const where: any = {};

  if (query.category) {
    where.category = String(query.category);
  }

  if (query.from || query.to) {
    where.expenseDate = {};

    if (query.from) {
      where.expenseDate.gte = parseDate(query.from, 'From date');
    }

    if (query.to) {
      where.expenseDate.lte = parseDate(query.to, 'To date');
    }
  }

  const [expenses, total, aggregate] = await prisma.$transaction([
    prisma.feedExpense.findMany({
      where,
      include: {
        recordedBy: {
          select: { id: true }
        }
      },
      orderBy: { expenseDate: 'desc' },
      skip,
      take: limit
    }),
    prisma.feedExpense.count({ where }),
    prisma.feedExpense.aggregate({
      where,
      _sum: { amount: true }
    })
  ]);

  return {
    expenses,
    totalAmount: Number(aggregate._sum.amount ?? 0),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function updateFeedExpense(
  userId: string,
  expenseId: string,
  data: any
) {
  await ensureApprovedUser(userId);

  const existing = await prisma.feedExpense.findUnique({
    where: { id: expenseId }
  });

  if (!existing) {
    throw new FeedError('Feed expense not found', 404);
  }

  const updateData: any = {};

  if (data.title !== undefined) {
    updateData.title = requireString(data.title, 'Expense title');
  }

  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }

  if (data.amount !== undefined) {
    updateData.amount = requirePositiveNumber(data.amount, 'Amount');
  }

  if (data.expenseDate !== undefined) {
    updateData.expenseDate = parseDate(data.expenseDate, 'Expense date');
  }

  if (data.category !== undefined) {
    updateData.category = requireString(data.category, 'Category');
  }

  return prisma.feedExpense.update({
    where: { id: expenseId },
    data: updateData
  });
}

export async function deleteFeedExpense(
  userId: string,
  expenseId: string
) {
  await ensureApprovedUser(userId);

  const existing = await prisma.feedExpense.findUnique({
    where: { id: expenseId }
  });

  if (!existing) {
    throw new FeedError('Feed expense not found', 404);
  }

  return prisma.feedExpense.delete({
    where: { id: expenseId }
  });
}

// --------------------------------------------------
// FEED PURCHASES
// --------------------------------------------------

export async function createFeedPurchase(
  userId: string,
  data: any
) {
  await ensureApprovedUser(userId);

  const feedItemId = requireString(data.feedItemId, 'Feed item');
  const quantity = requirePositiveNumber(data.quantity, 'Quantity');
  const unitPrice = requireNonNegativeNumber(data.unitPrice, 'Unit price');

  const feedItem = await prisma.feedItem.findUnique({
    where: { id: feedItemId }
  });

  if (!feedItem || !feedItem.isActive) {
    throw new FeedError('Active feed item not found', 404);
  }

  const totalCost = Number((quantity * unitPrice).toFixed(2));

 return prisma.$transaction(async (tx) => {
  const purchase = await tx.feedPurchase.create({
    data: {
      feedItemId,
      quantity,
      unitPrice,
      totalCost,
      supplier: data.supplier?.trim() || null,
      invoiceNumber: data.invoiceNumber?.trim() || null,
      purchaseDate: parseDate(
        data.purchaseDate,
        'Purchase date',
        true
      ),
      notes: data.notes?.trim() || null,
      recordedById: userId
    }
  });

  const updatedFeedItem = await tx.feedItem.update({
    where: { id: feedItemId },
    data: {
      currentStock: {
        increment: quantity
      }
    }
  });

  return {
    ...purchase,
    feedItem: updatedFeedItem
  };
});
}

export async function getFeedPurchases(
  userId: string,
  query: any
) {
  await ensureApprovedUser(userId);

  const { page, limit, skip } = getPagination(query);

  const where: any = {};

  if (query.feedItemId) {
    where.feedItemId = String(query.feedItemId);
  }

  if (query.from || query.to) {
    where.purchaseDate = {};

    if (query.from) {
      where.purchaseDate.gte = parseDate(query.from, 'From date');
    }

    if (query.to) {
      where.purchaseDate.lte = parseDate(query.to, 'To date');
    }
  }

  const [purchases, total] = await prisma.$transaction([
    prisma.feedPurchase.findMany({
      where,
      include: {
        feedItem: true,
        recordedBy: {
          select: { id: true }
        }
      },
      orderBy: { purchaseDate: 'desc' },
      skip,
      take: limit
    }),
    prisma.feedPurchase.count({ where })
  ]);

  return {
    purchases,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

// --------------------------------------------------
// FEED CONSUMPTION
// --------------------------------------------------

export async function createFeedConsumption(
  userId: string,
  data: any
) {
  await ensureApprovedUser(userId);

  const feedItemId = requireString(data.feedItemId, 'Feed item');
  const quantity = requirePositiveNumber(data.quantity, 'Quantity');

  const consumptionDate = parseDate(
    data.consumptionDate,
    'Consumption date',
    true
  );

  const feedItem = await prisma.feedItem.findUnique({
    where: { id: feedItemId }
  });

  if (!feedItem || !feedItem.isActive) {
    throw new FeedError('Active feed item not found', 404);
  }

  if (data.cowId) {
    const cow = await prisma.cow.findUnique({
      where: { id: String(data.cowId) },
      select: {
        id: true,
        status: true
      }
    });

    if (!cow || cow.status !== 'ACTIVE') {
      throw new FeedError('Active cow not found', 404);
    }
  }

  return prisma.$transaction(async (tx :any) => {
    // Atomic stock check and decrement.
    const stockUpdate = await tx.feedItem.updateMany({
      where: {
        id: feedItemId,
        isActive: true,
        currentStock: {
          gte: quantity
        }
      },
      data: {
        currentStock: {
          decrement: quantity
        }
      }
    });

    if (stockUpdate.count === 0) {
      throw new FeedError('Insufficient feed stock', 409);
    }

    return tx.feedConsumption.create({
      data: {
        feedItemId,
        cowId: data.cowId ? String(data.cowId) : null,
        quantity,
        consumptionDate,
        notes: data.notes?.trim() || null,
        recordedById: userId
      },
      include: {
        feedItem: true,
        cow: true,
        recordedBy: {
          select: { id: true }
        }
      }
    });
  });
}

export async function getFeedConsumptions(
  userId: string,
  query: any
) {
  await ensureApprovedUser(userId);

  const { page, limit, skip } = getPagination(query);

  const where: any = {};

  if (query.feedItemId) {
    where.feedItemId = String(query.feedItemId);
  }

  if (query.cowId) {
    where.cowId = String(query.cowId);
  }

  if (query.from || query.to) {
    where.consumptionDate = {};

    if (query.from) {
      where.consumptionDate.gte = parseDate(query.from, 'From date');
    }

    if (query.to) {
      where.consumptionDate.lte = parseDate(query.to, 'To date');
    }
  }

  const [consumptions, total] = await prisma.$transaction([
    prisma.feedConsumption.findMany({
      where,
      include: {
        feedItem: true,
        cow: true,
        recordedBy: {
          select: { id: true }
        }
      },
      orderBy: { consumptionDate: 'desc' },
      skip,
      take: limit
    }),
    prisma.feedConsumption.count({ where })
  ]);

  return {
    consumptions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}