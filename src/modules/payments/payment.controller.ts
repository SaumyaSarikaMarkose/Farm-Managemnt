
import type {
  Request,
  Response,
  NextFunction,
  RequestHandler
} from 'express';

import * as paymentService from './payment.service.js';

import {
  validateCreatePayment,
  validateUpdatePayment
} from './payment.validation.js';

import type {
  CreatePaymentDto,
  UpdatePaymentDto,
  PaymentFilters
} from './payment.types.js';

function getUserId(req: Request): string {
  if (!req.userId) {
    throw new Error('Unauthorized');
  }

  return req.userId;
}

function getParam(
  req: Request,
  name: string
): string {
  const value = req.params[name];

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid ${name}`);
  }

  return value;
}

export const createPayment: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as CreatePaymentDto;
    const error = validateCreatePayment(data);

    if (error) {
      res.status(400).json({
        success: false,
        message: error
      });
      return;
    }

    const payment = await paymentService.createPayment(
      getUserId(req),
      getParam(req, 'id'),
      data
    );

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

export const getExpensePayments: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const payments = await paymentService.getExpensePayments(
      getUserId(req),
      getParam(req, 'id')
    );

    res.status(200).json({
      success: true,
      message: 'Expense payments retrieved successfully',
      data: payments
    });
  } catch (error) {
    next(error);
  }
};

export const getAllPayments: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const filters: PaymentFilters = {
      expenseId: req.query.expenseId as string | undefined,
      partnerId: req.query.partnerId as string | undefined,
      paymentMethod: req.query.paymentMethod as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10
    };

    const result = await paymentService.getAllPayments(
      getUserId(req),
      filters
    );

    res.status(200).json({
      success: true,
      message: 'Payments retrieved successfully',
      data: result.payments,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentById: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const payment = await paymentService.getPaymentById(
      getUserId(req),
      getParam(req, 'id')
    );

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

export const updatePayment: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as UpdatePaymentDto;
    const error = validateUpdatePayment(data);

    if (error) {
      res.status(400).json({
        success: false,
        message: error
      });
      return;
    }

    const payment = await paymentService.updatePayment(
      getUserId(req),
      getParam(req, 'id'),
      data
    );

    res.status(200).json({
      success: true,
      message: 'Payment updated successfully',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

export const deletePayment: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await paymentService.deletePayment(
      getUserId(req),
      getParam(req, 'id')
    );

    res.status(200).json({
      success: true,
      message: 'Payment deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentSummary: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const summary = await paymentService.getPaymentSummary(
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: 'Payment summary retrieved successfully',
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

export const getPartnerPaymentSummary: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const summary =
      await paymentService.getPartnerPaymentSummary(
        getUserId(req),
        getParam(req, 'id')
      );

    res.status(200).json({
      success: true,
      message: 'Partner payment summary retrieved successfully',
      data: summary
    });
  } catch (error) {
    next(error);
  }
};
