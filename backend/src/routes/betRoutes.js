import { Router } from "express";
import * as bets from "../controllers/betController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody, idParam } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/", asyncHandler(bets.list));
router.get("/:id", idParam(), asyncHandler(bets.getOne));

router.post("/", requireAuth, validateBody({
  question: v => v.length >= 10 || "Too short, use at least 10 characters.",
  optionA:  v => v !== "" || "Option A can't be empty.",
  optionB:  v => v !== "" || "Option B can't be empty.",
  category: v => v !== "" || "Choose a category.",
  hours:    v => [1, 6, 24, 72].includes(Number(v)) || "Closing time must be 1, 6, 24 or 72 hours."
}), asyncHandler(bets.create));

router.delete("/:id", requireAuth, idParam(), asyncHandler(bets.remove));

router.post("/:id/vote", requireAuth, idParam(), validateBody({
  side: v => ["A", "B"].includes(String(v).toUpperCase()) || "Pick option A or option B."
}), asyncHandler(bets.vote));

router.post("/:id/reactions", requireAuth, idParam(), validateBody({
  type: v => ["doubt", "hype", "shook"].includes(v) || "Unknown reaction."
}), asyncHandler(bets.react));

export default router;
