import { Router } from "express";
import * as users from "../controllers/userController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);                       // everything here is about "me"

router.get("/me/stats", asyncHandler(users.myStats));
router.get("/me/badges", asyncHandler(users.myBadges));
router.get("/me/ledger", asyncHandler(users.myLedger));
router.patch("/me/github", validateBody({
  github: v => v === "" || /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/.test(v) || "That isn't a valid GitHub username."
}), asyncHandler(users.updateGithub));

export default router;
