import type { Request, Response, NextFunction } from 'express';
import * as feedService from './feed.service.js';
import { FeedError } from './feed.validation.js';

function getUserId(req: Request): string {
  const userId = req.userId;

  if (!userId) {
    throw new FeedError('Authentication required', 401);
  }

  return userId;
}

function getParamId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== 'string' || !id.trim()) {
    throw new FeedError('Invalid or missing ID', 400);
  }

  return id;
}

function handleError(
  error: unknown,
  res: Response,
  next: NextFunction
) {
  if (error instanceof FeedError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  return next(error);
}

export async function createFeedItem(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.createFeedItem(getUserId(req), req.body);
    return res.status(201).json({ success: true, message: 'Feed item created', data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedItems(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedItems(getUserId(req), req.query);
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedItemById(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedItemById(getUserId(req),getParamId(req));
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function updateFeedItem(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.updateFeedItem(getUserId(req), getParamId(req), req.body);
    return res.json({ success: true, message: 'Feed item updated', data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function createFeedPurchase(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.createFeedPurchase(getUserId(req), req.body);
    return res.status(201).json({ success: true, message: 'Feed purchase recorded and stock updated', data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedPurchases(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedPurchases(getUserId(req), req.query);
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function createFeedConsumption(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.createFeedConsumption(getUserId(req), req.body);
    return res.status(201).json({ success: true, message: 'Feed consumption recorded and stock updated', data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedConsumptions(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedConsumptions(getUserId(req), req.query);
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedStock(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedStock(getUserId(req));
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getLowStockItems(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getLowStockItems(getUserId(req));
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedSummary(getUserId(req), req.query);
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function createFeedExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.createFeedExpense(getUserId(req), req.body);
    return res.status(201).json({ success: true, message: 'Feed expense recorded', data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getFeedExpenses(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.getFeedExpenses(getUserId(req), req.query);
    return res.json({ success: true, data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function updateFeedExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await feedService.updateFeedExpense(getUserId(req), getParamId(req), req.body);
    return res.json({ success: true, message: 'Feed expense updated', data: result });
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function deleteFeedExpense(req: Request, res: Response, next: NextFunction) {
  try {
    await feedService.deleteFeedExpense(getUserId(req), getParamId(req));
    return res.json({ success: true, message: 'Feed expense deleted' });
  } catch (error) {
    return handleError(error, res, next);
  }
}