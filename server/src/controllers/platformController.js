import { z } from "zod";
import { Application, AuditLog, Company, Feedback, Job, Message, Notification, Post, Profile, UploadScan, User } from "../models/index.js";
import { ApiError, asyncHandler } from "../utils/api.js";
import { uploadAsset } from "../services/uploads.js";
import { runCareerAi } from "../services/ai.js";
import { analyzeResumeText, extractResumeText } from "../services/resume.js";
import { scanUpload } from "../services/malware.js";
import { monitoringSnapshot } from "../services/observability.js";
import { audit } from "../services/audit.js";

export const meProfile = asyncHandler(async (req, res) => {
  res.json(await Profile.findOne({ user: req.user.id }).populate("user", "name email avatar role"));
});

export const readProfile = asyncHandler(async (req, res) => {
  const profile = await Profile.findOneAndUpdate({ user: req.params.userId }, { $inc: { views: 1 } }, { new: true })
    .populate("user", "name avatar role");
  if (!profile) throw new ApiError(404, "Profile not found");
  res.json(profile);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const input = z.object({
    headline: z.string().max(160).optional(),
    bio: z.string().max(2400).optional(),
    location: z.string().optional(),
    skills: z.array(z.string()).optional(),
    github: z.string().url().optional().or(z.literal("")),
    portfolio: z.string().url().optional().or(z.literal("")),
    socialLinks: z.record(z.string()).optional(),
    experience: z.array(z.record(z.any())).optional(),
    education: z.array(z.record(z.any())).optional(),
    certifications: z.array(z.record(z.any())).optional(),
    featuredProjects: z.array(z.record(z.any())).optional()
  }).parse(req.body);
  res.json(await Profile.findOneAndUpdate({ user: req.user.id }, input, { new: true, runValidators: true }));
});

export const uploadProfileAsset = asyncHandler(async (req, res) => {
  const field = z.enum(["avatar", "coverPhoto", "resume"]).parse(req.params.field);
  const url = await uploadAsset(req.file, field, { actor: req.user.id, requestId: req.id });
  if (field === "avatar") await User.updateOne({ _id: req.user.id }, { avatar: url });
  else await Profile.updateOne({ user: req.user.id }, { [field]: url });
  res.status(201).json({ url });
});

export const createCompany = asyncHandler(async (req, res) => {
  const input = z.object({
    name: z.string().min(2),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    description: z.string().optional(),
    website: z.string().url().optional(),
    locations: z.array(z.string()).optional()
  }).parse(req.body);
  res.status(201).json(await Company.create({ ...input, owner: req.user.id }));
});

export const myCompanies = asyncHandler(async (req, res) => {
  res.json(await Company.find({ owner: req.user.id }).sort({ name: 1 }));
});

export const chatThread = asyncHandler(async (req, res) => {
  res.json(await Message.find({
    $or: [
      { sender: req.user.id, recipient: req.params.userId },
      { sender: req.params.userId, recipient: req.user.id }
    ]
  }).sort({ createdAt: 1 }).limit(100));
});

export const conversations = asyncHandler(async (req, res) => {
  const messages = await Message.find({
    $or: [{ sender: req.user.id }, { recipient: req.user.id }]
  }).sort({ createdAt: -1 }).populate("sender recipient", "name avatar role").limit(200);
  const peers = new Map();
  messages.forEach((message) => {
    const peer = String(message.sender._id) === req.user.id ? message.recipient : message.sender;
    if (!peers.has(String(peer._id))) peers.set(String(peer._id), { peer, lastMessage: message });
  });
  res.json([...peers.values()]);
});

export const discoverUsers = asyncHandler(async (req, res) => {
  const q = z.string().min(1).parse(req.query.q || "");
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  res.json(await User.find({ _id: { $ne: req.user.id }, $or: [{ name: regex }, { email: regex }] }).select("name avatar role email").limit(8));
});

export const notifications = asyncHandler(async (req, res) => {
  res.json(await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30));
});

export const markNotification = asyncHandler(async (req, res) => {
  const item = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { readAt: new Date() },
    { new: true }
  );
  if (!item) throw new ApiError(404, "Notification not found");
  res.json(item);
});

export const aiWorkflow = asyncHandler(async (req, res) => {
  const { context } = z.object({ context: z.string().min(20).max(30000) }).parse(req.body);
  res.json({ result: await runCareerAi(req.params.task, context) });
});

export const analyzeResume = asyncHandler(async (req, res) => {
  await scanUpload(req.file, { actor: req.user.id, requestId: req.id });
  const extracted = await extractResumeText(req.file, req.body.text);
  const { text } = extracted;
  if (text.length < 30) throw new ApiError(422, "Resume text could not be extracted; upload a text-readable resume or paste text");
  const analysis = analyzeResumeText(text, extracted.source);
  await Profile.updateOne({ user: req.user.id }, {
    resumeText: text,
    resumeSkills: analysis.skills,
    resumeSections: analysis.sections,
    $push: { resumeAnalyses: { score: analysis.score, summary: analysis.summary, skills: analysis.skills, sections: analysis.sections, ats: analysis.ats, source: analysis.source } }
  });
  res.json(analysis);
});

export const publicMetrics = asyncHandler(async (_req, res) => {
  const [developers, jobs, companies] = await Promise.all([
    User.countDocuments({ role: "developer", isActive: true }),
    Job.countDocuments({ status: "open" }),
    Company.countDocuments()
  ]);
  res.json({ developers, jobs, companies });
});

export const matchJobs = asyncHandler(async (req, res) => {
  const profile = await Profile.findOne({ user: req.user.id }).select("skills resumeSkills");
  const skills = [...new Set([...(profile?.skills || []), ...(profile?.resumeSkills || [])])];
  const jobs = await Job.find({ status: "open", skills: { $in: skills } }).populate("company", "name logo").limit(20);
  res.json(jobs.map((job) => {
    const matchedSkills = job.skills.filter((skill) => skills.includes(skill));
    return { job, matchedSkills, score: Math.round((matchedSkills.length / Math.max(job.skills.length, 1)) * 100) };
  }).sort((a, b) => b.score - a.score));
});

export const globalSearch = asyncHandler(async (req, res) => {
  const q = z.string().min(2).parse(req.query.q);
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [developers, jobs, companies] = await Promise.all([
    Profile.find({ $or: [{ headline: regex }, { skills: regex }, { bio: regex }] }).populate("user", "name avatar").limit(8),
    Job.find({ $or: [{ title: regex }, { skills: regex }] }).populate("company", "name logo").limit(8),
    Company.find({ name: regex }).limit(8)
  ]);
  res.json({ developers, jobs, companies });
});

export const developerDashboard = asyncHandler(async (req, res) => {
  const [applicationRows, profile, savedJobs, activity] = await Promise.all([
    Application.find({ applicant: req.user.id }).select("status createdAt updatedAt"),
    Profile.findOne({ user: req.user.id }).select("views resumeAnalyses"),
    User.findById(req.user.id).select("savedJobs")
    , AuditLog.find({ actor: req.user.id }).select("action createdAt").sort({ createdAt: -1 }).limit(10)
  ]);
  const applicationAnalytics = applicationRows.reduce((counts, item) => ({ ...counts, [item.status]: (counts[item.status] || 0) + 1 }), {});
  res.json({ applications: applicationRows.length, applicationAnalytics, profileViews: profile?.views || 0, savedJobs: savedJobs?.savedJobs.length || 0, resumeScores: profile?.resumeAnalyses || [], activity });
});

export const recruiterDashboard = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user.id }).select("_id status");
  const applications = await Application.find({ job: { $in: jobs.map((job) => job.id) } }).select("status");
  const funnel = applications.reduce((counts, item) => ({ ...counts, [item.status]: (counts[item.status] || 0) + 1 }), {});
  res.json({ totalJobs: jobs.length, applications: applications.length, funnel });
});

export const adminDashboard = asyncHandler(async (_req, res) => {
  const [users, jobs, posts, reports, uploadFailures] = await Promise.all([
    User.countDocuments(), Job.countDocuments(), Post.countDocuments(), Feedback.find().sort({ createdAt: -1 }).limit(12),
    UploadScan.countDocuments({ verdict: { $in: ["infected", "blocked"] } })
  ]);
  res.json({ users, jobs, posts, reports, uploadFailures });
});

export const adminUsers = asyncHandler(async (_req, res) => {
  res.json(await User.find().select("name email role isActive moderationStatus moderationReason emailVerifiedAt createdAt").sort({ createdAt: -1 }).limit(100));
});

export const adminUpdateUser = asyncHandler(async (req, res) => {
  const input = z.object({
    role: z.enum(["developer", "recruiter", "admin"]).optional(),
    isActive: z.boolean().optional(),
    moderationStatus: z.enum(["active", "suspended", "banned"]).optional(),
    moderationReason: z.string().max(500).optional()
  }).parse(req.body);
  if (input.moderationStatus && input.moderationStatus !== "active") input.isActive = false;
  if (input.moderationStatus === "active") input.isActive = true;
  if (input.moderationStatus) input.moderatedAt = new Date();
  const user = await User.findByIdAndUpdate(req.params.id, input, { new: true }).select("name email role isActive");
  if (!user) throw new ApiError(404, "User not found");
  await audit(req, "admin.user.moderate", { entityType: "User", entity: user.id, metadata: input });
  res.json(user);
});

export const adminReports = asyncHandler(async (_req, res) => {
  res.json(await Feedback.find().populate("user", "name email").sort({ createdAt: -1 }).limit(100));
});

export const adminUpdateReport = asyncHandler(async (req, res) => {
  const input = z.object({
    status: z.enum(["open", "reviewing", "resolved"]),
    resolution: z.string().max(1200).optional()
  }).parse(req.body);
  const resolution = input.status === "resolved" ? { resolvedBy: req.user.id, resolvedAt: new Date() } : {};
  const report = await Feedback.findByIdAndUpdate(req.params.id, { ...input, ...resolution }, { new: true });
  if (!report) throw new ApiError(404, "Report not found");
  await audit(req, "admin.report.update", { entityType: "Feedback", entity: report.id, metadata: { status: input.status } });
  res.json(report);
});

export const adminAudit = asyncHandler(async (_req, res) => {
  res.json(await AuditLog.find().populate("actor", "name email role").sort({ createdAt: -1 }).limit(100));
});

export const adminObservability = asyncHandler(async (_req, res) => {
  const [uploads, recentErrors] = await Promise.all([
    UploadScan.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }, { $group: { _id: "$verdict", count: { $sum: 1 } } }]),
    AuditLog.find({ status: "failed" }).select("action createdAt metadata").sort({ createdAt: -1 }).limit(12)
  ]);
  res.json({ ...monitoringSnapshot(), uploads, recentErrors });
});
