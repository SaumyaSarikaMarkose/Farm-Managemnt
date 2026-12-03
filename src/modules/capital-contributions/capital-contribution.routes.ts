import { Router } from 'express';

import * as ContributionController from './capital-contribution.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);


// IMPORTANT: Static routes must come before /:id

router.post(
  '/',
  ContributionController.createContribution
);

router.get(
  '/',
  ContributionController.getAllContributions
);

router.get(
  '/members',
  ContributionController.getMemberContributionSummary
);

router.get(
  '/members/:partnerId',
  ContributionController.getMemberContributions
);

router.get(
  '/:id',
  ContributionController.getContributionById
);

export default router;