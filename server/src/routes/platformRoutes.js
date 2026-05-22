import { Router } from "express";
import { protect, requireRole } from "../middlewares/auth.js";
import { upload } from "../middlewares/upload.js";
import { aiLimiter } from "../middlewares/security.js";
import {
  adminAudit, adminDashboard, adminObservability, adminReports, adminUpdateReport, adminUpdateUser, adminUsers, aiWorkflow, analyzeResume, chatThread, conversations, createCompany, developerDashboard, discoverUsers, globalSearch, markNotification, matchJobs,
  meProfile, myCompanies, notifications, publicMetrics, readProfile, recruiterDashboard, updateProfile, uploadProfileAsset
} from "../controllers/platformController.js";

const router = Router();
router.get("/metrics/public", publicMetrics);
router.get("/profiles/me", protect, meProfile);
router.get("/profiles/:userId", readProfile);
router.patch("/profiles/me", protect, updateProfile);
router.post("/profiles/assets/:field", protect, upload.single("file"), uploadProfileAsset);
router.post("/companies", protect, requireRole("recruiter", "admin"), createCompany);
router.get("/companies/me", protect, requireRole("recruiter", "admin"), myCompanies);
router.get("/messages/:userId", protect, chatThread);
router.get("/messages", protect, conversations);
router.get("/users/discover", protect, discoverUsers);
router.get("/notifications", protect, notifications);
router.patch("/notifications/:id", protect, markNotification);
router.post("/ai/:task", protect, aiLimiter, aiWorkflow);
router.get("/ai/job-match/me", protect, aiLimiter, matchJobs);
router.post("/resumes/analyze", protect, aiLimiter, upload.single("file"), analyzeResume);
router.get("/search", protect, globalSearch);
router.get("/dashboards/developer", protect, developerDashboard);
router.get("/dashboards/recruiter", protect, requireRole("recruiter", "admin"), recruiterDashboard);
router.get("/dashboards/admin", protect, requireRole("admin"), adminDashboard);
router.get("/admin/users", protect, requireRole("admin"), adminUsers);
router.patch("/admin/users/:id", protect, requireRole("admin"), adminUpdateUser);
router.get("/admin/reports", protect, requireRole("admin"), adminReports);
router.patch("/admin/reports/:id", protect, requireRole("admin"), adminUpdateReport);
router.get("/admin/audit", protect, requireRole("admin"), adminAudit);
router.get("/admin/observability", protect, requireRole("admin"), adminObservability);
export default router;
