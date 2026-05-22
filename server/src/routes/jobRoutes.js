import { Router } from "express";
import { protect, requireRole } from "../middlewares/auth.js";
import { applicants, applyJob, createJob, listJobs, moveApplicant, myApplications, myJobs, removeJob, saveJob, shortlistApplicant, updateJob } from "../controllers/jobController.js";

const router = Router();
router.get("/", listJobs);
router.get("/applications/me", protect, myApplications);
router.get("/mine", protect, requireRole("recruiter", "admin"), myJobs);
router.patch("/applications/:applicationId/status", protect, requireRole("recruiter", "admin"), moveApplicant);
router.patch("/applications/:applicationId/shortlist", protect, requireRole("recruiter", "admin"), shortlistApplicant);
router.post("/", protect, requireRole("recruiter", "admin"), createJob);
router.patch("/:id", protect, requireRole("recruiter", "admin"), updateJob);
router.delete("/:id", protect, requireRole("recruiter", "admin"), removeJob);
router.post("/:id/save", protect, saveJob);
router.post("/:id/apply", protect, requireRole("developer", "admin"), applyJob);
router.get("/:id/applicants", protect, requireRole("recruiter", "admin"), applicants);
export default router;
