
import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware.js';
import * as paymentController from '../payments/payment.controller.js';
import * as expenseController from './expense.controller.js';

const router = Router();

// All expense routes require authentication.
router.use(authenticate);

// Create
router.post('/', expenseController.createExpense);

// Static routes must be registered before /:id.
router.get('/summary', expenseController.getExpenseSummary);
router.get('/categories', expenseController.getExpenseCategories);

// List
router.get('/', expenseController.getAllExpenses);

// Individual expense
router.get('/:id', expenseController.getExpenseById);
router.patch('/:id', expenseController.updateExpense);
router.delete('/:id', expenseController.deleteExpense);

// Approval workflow
router.patch('/:id/approve', expenseController.approveExpense);
router.patch('/:id/reject', expenseController.rejectExpense);


router.post('/:id/payments', paymentController.createPayment);
router.get('/:id/payments', paymentController.getExpensePayments);

export default router;
