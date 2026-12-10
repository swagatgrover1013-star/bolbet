import { Router } from "express";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

const registerRules = validateBody({
  fullName: v => (v.length >= 3 && /^[A-Za-z][A-Za-z .'-]*$/.test(v)) || "Enter your full name (letters and spaces).",
  username: v => auth.USERNAME_RE.test(v) || "Username: 3-15 lowercase letters, numbers or _.",
  email:    v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "That email doesn't look right.",
  phone:    v => v === "" || /^[6-9]\d{9}$/.test(v) || "Use a 10-digit Indian mobile number.",
  password: v => (typeof v === "string" && v.length >= 8) || "Password must be at least 8 characters.",
  year:     v => [1, 2, 3, 4].includes(Number(v)) || "Choose your year.",
  collegeId: v => Number(v) > 0 || "Choose your college.",
  interests: v => (Array.isArray(v) && v.length >= 2) || "Pick at least two vibes."
});

router.post("/register", registerRules, asyncHandler(auth.register));
router.post("/login", validateBody({
  username: v => v !== "" || "Enter your username.",
  password: v => v !== "" || "Enter your password."
}), asyncHandler(auth.login));
router.post("/logout", asyncHandler(auth.logout));
router.get("/me", requireAuth, asyncHandler(auth.me));
router.get("/check-username", asyncHandler(auth.checkUsername));

export default router;
