import type {
  Request,
  Response,
  NextFunction
} from 'express';

import * as incomeService from './income.service.js';

import type {
  CreateIncomeDto,
  UpdateIncomeDto,
  IncomeFilters
} from './income.types.js';

function getUserId(req: Request): string {
  if (!req.userId) {
    throw new Error('Unauthorized');
  }

  return req.userId;
}

function getRouteParam(req: Request, name: string): string {
  const value = req.params[name];

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid or missing route parameter: ${name}`);
  }

  return value;
}

export async function createIncome(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await incomeService.createIncome(
      getUserId(req),
      req.body as CreateIncomeDto
    );

    res.status(201).json({
      success: true,
      message: 'Income recorded successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function getAllIncomes(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const filters: IncomeFilters = {
      partnerId: req.query.partnerId as string,
      category: req.query.category as IncomeFilters['category'],
      status: req.query.status as IncomeFilters['status'],
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10
    };

    const result = await incomeService.getAllIncomes(
      getUserId(req),
      filters
    );

    res.status(200).json({
      success: true,
      message: 'Income records fetched successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function getIncomeById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
   const result = await incomeService.getIncomeById(
  getUserId(req),
  getRouteParam(req, 'id')
);

    res.status(200).json({
      success: true,
      message: 'Income record fetched successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function updateIncome(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await incomeService.updateIncome(
      getUserId(req),
      getRouteParam(req, 'id'),
      req.body as UpdateIncomeDto
    );

    res.status(200).json({
      success: true,
      message: 'Income updated successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function approveIncome(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
   const result = await incomeService.approveIncome(
      getUserId(req),
      getRouteParam(req, 'id')
    );

    res.status(200).json({
      success: true,
      message: 'Income approved successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function rejectIncome(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await incomeService.rejectIncome(
      getUserId(req),
      getRouteParam(req, 'id')
    );

    res.status(200).json({
      success: true,
      message: 'Income rejected successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteIncome(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    await incomeService.deleteIncome(
      getUserId(req),
      getRouteParam(req, 'id')
    );

    res.status(200).json({
      success: true,
      message: 'Income deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

export async function getIncomeSummary(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await incomeService.getIncomeSummary(
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: 'Income summary fetched successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function getIncomeCategories(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = incomeService.getIncomeCategories();

    res.status(200).json({
      success: true,
      message: 'Income categories fetched successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
}