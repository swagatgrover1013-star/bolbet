import { Router } from "express";
import * as posts from "../controllers/postController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody, idParam } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

const postRules = validateBody({
  title: v => (v.length >= 5 && v.length <= 80) || "Headline: 5 to 80 characters.",
  body:  v => (v.length >= 10 && v.length <= 280) || "Your take: 10 to 280 characters."
});

router.get("/", asyncHandler(posts.list));
router.post("/", requireAuth, postRules, asyncHandler(posts.create));
router.put("/:id", requireAuth, idParam(), postRules, asyncHandler(posts.update));
router.delete("/:id", requireAuth, idParam(), asyncHandler(posts.remove));
router.post("/:id/like", requireAuth, idParam(), asyncHandler(posts.toggleLike));

export default router;
