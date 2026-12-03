
import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware.js';
import * as paymentController from './payment.controller.js';

const router = Router();

router.use(authenticate);

router.post(
  '/expenses/:expenseId/payments',
  paymentController.createPayment
);

// Static routes before /:id
router.get('/summary', paymentController.getPaymentSummary);

// List all payments
router.get('/', paymentController.getAllPayments);

// Individual payment
router.get('/:id', paymentController.getPaymentById);
router.patch('/:id', paymentController.updatePayment);
router.delete('/:id', paymentController.deletePayment);

export default router;
