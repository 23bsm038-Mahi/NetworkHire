import { z } from "zod";
import { Application, Job, Profile, User } from "../models/index.js";
import { ApiError, asyncHandler, pageOptions } from "../utils/api.js";
import { notify } from "../services/notifications.js";
import { audit } from "../services/audit.js";
import { getRedis } from "../config/redis.js";
import { sendJobEmail } from "../services/mailer.js";

const jobInput = z.object({
  title: z.string().min(3),
  description: z.string().min(40),
  company: z.string(),
  workplace: z.enum(["remote", "hybrid", "onsite"]).default("remote"),
  type: z.enum(["internship", "full-time", "part-time", "contract"]),
  level: z.enum(["entry", "mid", "senior", "lead"]).default("entry"),
  skills: z.array(z.string()).default([]),
  salary: z.object({ min: z.number().optional(), max: z.number().optional(), currency: z.string().optional() }).optional(),
  location: z.string().optional()
});

export const listJobs = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pageOptions(req.query);
  const filter = { status: "open" };
  if (req.query.workplace) filter.workplace = req.query.workplace;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.level) filter.level = req.query.level;
  if (req.query.company) filter.company = req.query.company;
  if (req.query.minSalary) filter["salary.max"] = { $gte: Number(req.query.minSalary) };
  if (req.query.maxSalary) filter["salary.min"] = { $lte: Number(req.query.maxSalary) };
  if (req.query.location) filter.location = new RegExp(req.query.location, "i");
  if (req.query.skills) filter.skills = { $in: String(req.query.skills).split(",").map((skill) => new RegExp(skill.trim(), "i")) };
  if (req.query.q) filter.$text = { $search: req.query.q };
  const cache = getRedis();
  const cacheKey = `jobs:${JSON.stringify(req.query)}`;
  const cached = cache?.status === "ready" ? await cache.get(cacheKey) : null;
  if (cached) return res.json(JSON.parse(cached));
  const [items, total] = await Promise.all([
    Job.find(filter).populate("company recruiter", "name logo").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Job.countDocuments(filter)
  ]);
  const response = { items, total, page, pages: Math.ceil(total / limit) };
  if (cache?.status === "ready") await cache.set(cacheKey, JSON.stringify(response), "EX", 60);
  res.json(response);
});

export const createJob = asyncHandler(async (req, res) => {
  const input = jobInput.parse(req.body);
  const job = await Job.create({ ...input, recruiter: req.user.id });
  await audit(req, "job.create", { entityType: "Job", entity: job.id });
  res.status(201).json(await job.populate("company", "name logo"));
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, recruiter: req.user.id });
  if (!job) throw new ApiError(404, "Job not found");
  Object.assign(job, jobInput.partial().parse(req.body));
  await job.save();
  await audit(req, "job.update", { entityType: "Job", entity: job.id });
  res.json(job);
});

export const removeJob = asyncHandler(async (req, res) => {
  const job = await Job.findOneAndDelete({ _id: req.params.id, recruiter: req.user.id });
  if (!job) throw new ApiError(404, "Job not found");
  await audit(req, "job.delete", { entityType: "Job", entity: job.id });
  res.status(204).end();
});

export const saveJob = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $addToSet: { savedJobs: req.params.id } });
  res.status(204).end();
});

export const applyJob = asyncHandler(async (req, res) => {
  const input = z.object({ resume: z.string().url().optional(), coverLetter: z.string().max(5000).optional() }).parse(req.body);
  const [job, profile] = await Promise.all([
    Job.findOne({ _id: req.params.id, status: "open" }).populate("recruiter company", "name email"),
    Profile.findOne({ user: req.user.id }).select("resume")
  ]);
  if (!job) throw new ApiError(404, "Open job not found");
  const application = await Application.create({ ...input, resume: input.resume || profile?.resume, job: job.id, applicant: req.user.id });
  await Job.updateOne({ _id: job.id }, { $inc: { applicantsCount: 1 } });
  await audit(req, "application.create", { entityType: "Application", entity: application.id, metadata: { job: job.id } });
  await notify({
    user: job.recruiter,
    actor: req.user.id,
    type: "application",
    title: "New job application",
    body: `${req.user.name} applied for ${job.title}`,
    link: `/recruiter/jobs/${job.id}`
  });
  await Promise.all([
    sendJobEmail("application-received", req.user, { job }),
    sendJobEmail("recruiter-application", job.recruiter, { job, applicant: req.user })
  ]);
  res.status(201).json(application);
});

export const myJobs = asyncHandler(async (req, res) => {
  res.json(await Job.find({ recruiter: req.user.id }).populate("company", "name logo").sort({ createdAt: -1 }));
});

export const myApplications = asyncHandler(async (req, res) => {
  res.json(await Application.find({ applicant: req.user.id }).populate({ path: "job", populate: { path: "company", select: "name logo" } }).sort({ createdAt: -1 }));
});

export const applicants = asyncHandler(async (req, res) => {
  const ownedJob = await Job.exists({ _id: req.params.id, recruiter: req.user.id });
  if (!ownedJob) throw new ApiError(404, "Job not found");
  const filter = { job: req.params.id };
  if (req.query.status) filter.status = req.query.status;
  res.json(await Application.find(filter).populate("applicant", "name email avatar").sort({ updatedAt: -1 }));
});

export const moveApplicant = asyncHandler(async (req, res) => {
  const status = z.enum(["applied", "screening", "interview", "offer", "hired", "rejected"]).parse(req.body.status);
  const application = await Application.findById(req.params.applicationId).populate("job");
  if (!application || String(application.job.recruiter) !== req.user.id) throw new ApiError(404, "Application not found");
  application.status = status;
  await application.save();
  await audit(req, "application.pipeline", { entityType: "Application", entity: application.id, metadata: { status } });
  await notify({
    user: application.applicant,
    actor: req.user.id,
    type: "application",
    title: "Application updated",
    body: `${application.job.title} moved to ${status}`,
    link: "/applications"
  });
  res.json(application);
});

export const shortlistApplicant = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.applicationId).populate("job");
  if (!application || String(application.job.recruiter) !== req.user.id) throw new ApiError(404, "Application not found");
  const { shortlisted, note } = z.object({ shortlisted: z.boolean(), note: z.string().max(1200).optional() }).parse(req.body);
  application.shortlistedAt = shortlisted ? new Date() : undefined;
  if (note) application.pipelineNotes.push({ author: req.user.id, note, at: new Date() });
  await application.save();
  await audit(req, "application.shortlist", { entityType: "Application", entity: application.id, metadata: { shortlisted } });
  res.json(application);
});
