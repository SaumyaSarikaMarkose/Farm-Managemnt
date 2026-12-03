import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware.js';

import * as controller from './milk-production.controller.js';

const router = Router();

router.use(authenticate);

// Create production
router.post('/', controller.createMilkProduction);

// List and filter production
router.get('/', controller.getAllMilkProductions);

// Reports
router.get('/daily-summary', controller.getDailyMilkSummary);
router.get('/monthly-summary', controller.getMonthlyMilkSummary);

// Individual cow history
router.get('/cow/:cowId', controller.getCowMilkHistory);

// Individual production record
router.get('/:id', controller.getMilkProductionById);
router.patch('/:id', controller.updateMilkProduction);
router.delete('/:id', controller.deleteMilkProduction);

export default router;