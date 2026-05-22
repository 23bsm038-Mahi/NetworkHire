import { Router } from "express";
import { authLimiter } from "../middlewares/security.js";
import { forgotPassword, googleLogin, login, logout, refresh, register, resetPassword, session, verifyEmail } from "../controllers/authController.js";
import { protect } from "../middlewares/auth.js";

const router = Router();
router.use(authLimiter);
router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/session", protect, session);
router.post("/verify-email", verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
export default router;
