
import type {
  Request,
  Response,
  NextFunction,
  RequestHandler
} from 'express';

import * as expenseService from './expense.service.js';

import {
  validateCreateExpense,
  validateUpdateExpense
} from './expense.validation.js';

import type {
  CreateExpenseDto,
  UpdateExpenseDto,
  ExpenseFilters
} from './expense.types.js';

function getUserId(req: Request): string {
  if (!req.userId) {
    throw new Error('Unauthorized');
  }

  return req.userId;
}

function getExpenseId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('Invalid expense ID');
  }

  return id;
}

export const createExpense: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as CreateExpenseDto;

    const validationError = validateCreateExpense(data);

    if (validationError) {
      res.status(400).json({
        success: false,
        message: validationError
      });
      return;
    }

    const expense = await expenseService.createExpense(
      getUserId(req),
      data
    );

    res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      data: expense
    });
  } catch (error) {
    next(error);
  }
};

export const getAllExpenses: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const filters: ExpenseFilters = {
      status: req.query.status as ExpenseFilters['status'],
      category: req.query.category as ExpenseFilters['category'],
      search: req.query.search as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10
    };

    const result = await expenseService.getAllExpenses(
      getUserId(req),
      filters
    );

    res.status(200).json({
      success: true,
      message: 'Expenses retrieved successfully',
      data: result.expenses,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
};

export const getExpenseById: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const expense = await expenseService.getExpenseById(
      getUserId(req),
      getExpenseId(req)
    );

    res.status(200).json({
      success: true,
      data: expense
    });
  } catch (error) {
    next(error);
  }
};

export const updateExpense: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as UpdateExpenseDto;

    const validationError = validateUpdateExpense(data);

    if (validationError) {
      res.status(400).json({
        success: false,
        message: validationError
      });
      return;
    }

    const expense = await expenseService.updateExpense(
      getUserId(req),
      getExpenseId(req),
      data
    );

    res.status(200).json({
      success: true,
      message: 'Expense updated successfully',
      data: expense
    });
  } catch (error) {
    next(error);
  }
};

export const approveExpense: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const expense = await expenseService.approveExpense(
      getUserId(req),
      getExpenseId(req)
    );

    res.status(200).json({
      success: true,
      message: 'Expense approved successfully',
      data: expense
    });
  } catch (error) {
    next(error);
  }
};

export const rejectExpense: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const expense = await expenseService.rejectExpense(
      getUserId(req),
      getExpenseId(req)
    );

    res.status(200).json({
      success: true,
      message: 'Expense rejected successfully',
      data: expense
    });
  } catch (error) {
    next(error);
  }
};

export const deleteExpense: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await expenseService.deleteExpense(
      getUserId(req),
      getExpenseId(req)
    );

    res.status(200).json({
      success: true,
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getExpenseSummary: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const summary = await expenseService.getExpenseSummary(
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: 'Expense summary retrieved successfully',
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

export const getExpenseCategories: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories =
      await expenseService.getExpenseCategories(getUserId(req));

    res.status(200).json({
      success: true,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};
