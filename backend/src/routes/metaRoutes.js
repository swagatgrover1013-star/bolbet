import { Router } from "express";
import * as meta from "../controllers/metaController.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/health", asyncHandler(meta.health));
router.get("/feed", asyncHandler(meta.feed));
router.get("/leaderboard", asyncHandler(meta.leaderboard));
router.get("/meta/colleges", asyncHandler(meta.colleges));
router.get("/meta/categories", asyncHandler(meta.categories));
router.get("/meta/db-overview", asyncHandler(meta.dbOverview));

export default router;
