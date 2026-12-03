import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import * as feedController from './feed.controller.js';

const router = Router();

router.use(authenticate);

// Feed items
router.post('/items', feedController.createFeedItem);
router.get('/items', feedController.getFeedItems);
router.get('/items/:id', feedController.getFeedItemById);
router.patch('/items/:id', feedController.updateFeedItem);

// Purchases
router.post('/purchases', feedController.createFeedPurchase);
router.get('/purchases', feedController.getFeedPurchases);

// Consumption
router.post('/consumptions', feedController.createFeedConsumption);
router.get('/consumptions', feedController.getFeedConsumptions);

// Stock and reports
router.get('/stock', feedController.getFeedStock);
router.get('/low-stock', feedController.getLowStockItems);
router.get('/summary', feedController.getFeedSummary);

// Feed expenses
router.post('/expenses', feedController.createFeedExpense);
router.get('/expenses', feedController.getFeedExpenses);
router.patch('/expenses/:id', feedController.updateFeedExpense);
router.delete('/expenses/:id', feedController.deleteFeedExpense);

export default router;