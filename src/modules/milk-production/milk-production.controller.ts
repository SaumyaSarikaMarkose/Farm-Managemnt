import type {
  Request,
  Response,
  NextFunction
} from 'express';

import * as milkProductionService from './milk-production.service.js';

import {
  validateCreateMilkProduction,
  validateUpdateMilkProduction,
  validateDateQuery
} from './milk-production.validation.js';

import { AppError } from './milk-production.types.js';

function getUserId(req: Request): string {
  const userId = req.userId;

  if (!userId) {
    throw new AppError(401, 'Authentication required.');
  }

  return userId;
}

function parsePagination(req: Request) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new AppError(400, 'Page must be positive and limit must be between 1 and 100.');
  }

  return { page, limit };
}

export async function createMilkProduction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = getUserId(req);
    const input = validateCreateMilkProduction(req.body);

    const record = await milkProductionService.createMilkProduction(
      userId,
      input
    );

    res.status(201).json({
      success: true,
      message: 'Milk production recorded successfully.',
      data: record
    });
  } catch (error) {
    next(error);
  }
}

export async function getAllMilkProductions(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = getUserId(req);
    const { page, limit } = parsePagination(req);

    const cowId = typeof req.query.cowId === 'string'
      ? req.query.cowId
      : undefined;

    const fromDate = req.query.fromDate !== undefined
      ? validateDateQuery(req.query.fromDate, 'fromDate')
      : undefined;

    const toDate = req.query.toDate !== undefined
      ? validateDateQuery(req.query.toDate, 'toDate')
      : undefined;

   const result = await milkProductionService.getAllMilkProductions(
  userId,
  {
    page,
    limit,
    ...(cowId ? { cowId } : {}),
    ...(fromDate ? { fromDate } : {}),
    ...(toDate ? { toDate } : {})
  }
);
    res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
}

export async function getMilkProductionById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const record = await milkProductionService.getMilkProductionById(
      getUserId(req),
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    next(error);
  }
}

export async function updateMilkProduction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = validateUpdateMilkProduction(req.body);

    const record = await milkProductionService.updateMilkProduction(
      getUserId(req),
      String(req.params.id),
      input
    );

    res.status(200).json({
      success: true,
      message: 'Milk production updated successfully.',
      data: record
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMilkProduction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await milkProductionService.deleteMilkProduction(
      getUserId(req),
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
}

export async function getDailyMilkSummary(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const date = validateDateQuery(req.query.date, 'date');

    const result = await milkProductionService.getDailyMilkSummary(
      getUserId(req),
      date
    );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function getMonthlyMilkSummary(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const year = Number(req.query.year);
    const month = Number(req.query.month);

    const result = await milkProductionService.getMonthlyMilkSummary(
      getUserId(req),
      year,
      month
    );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function getCowMilkHistory(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await milkProductionService.getCowMilkHistory(
      getUserId(req),
      String(req.params.cowId)
    );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}