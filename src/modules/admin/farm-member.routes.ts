import { Router } from "express";
import { FarmMemberController } from "./farm-member.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireSuperAdmin } from "../../middleware/require-super-admin.middleware.js";
import { getPartnerPaymentSummary } from '../payments/payment.controller.js'

const router = Router();

router.use(authenticate);
router.use(requireSuperAdmin);

router.get("/eligible-users", FarmMemberController.getEligibleUsers);
router.post("/", FarmMemberController.addMember);
router.get("/", FarmMemberController.getMembers);

router.patch(
  "/:membershipId",
  FarmMemberController.updateRole
);

router.patch(
  "/:membershipId/status",
  FarmMemberController.updateStatus
);

router.delete(
  "/:membershipId",
  FarmMemberController.removeMember
);

router.get(
  "/members",
  FarmMemberController.getMembers
)


router.get('/:id/payment-summary', getPartnerPaymentSummary);

export default router;