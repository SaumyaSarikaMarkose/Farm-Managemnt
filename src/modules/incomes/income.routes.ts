import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware.js';
import * as incomeController from './income.controller.js';

const router = Router();

router.use(authenticate);

// Static routes
router.get('/summary', incomeController.getIncomeSummary);
router.get('/categories', incomeController.getIncomeCategories);

// Create income
router.post('/', incomeController.createIncome);

// List income
router.get('/', incomeController.getAllIncomes);

// Approve / reject
router.patch('/:id/approve', incomeController.approveIncome);
router.patch('/:id/reject', incomeController.rejectIncome);

// Individual income
router.get('/:id', incomeController.getIncomeById);
router.patch('/:id', incomeController.updateIncome);
router.delete('/:id', incomeController.deleteIncome);

export default router;