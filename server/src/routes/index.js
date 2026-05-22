import { Router } from "express";
import authRoutes from "./authRoutes.js";
import jobRoutes from "./jobRoutes.js";
import platformRoutes from "./platformRoutes.js";
import socialRoutes from "./socialRoutes.js";

const router = Router();
router.use("/auth", authRoutes);
router.use("/jobs", jobRoutes);
router.use(socialRoutes);
router.use(platformRoutes);
export default router;
