import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { Application, Comment, Company, Connection, Job, Message, Notification, Post, Profile, User } from "../models/index.js";
import { logger } from "../utils/logger.js";

async function seed() {
  await connectDatabase();
  await Promise.all([Application, Comment, Company, Connection, Job, Message, Notification, Post, Profile, User].map((model) => model.deleteMany({})));

  const developer = new User({ name: "Maya Developer", email: "maya@networkhire.dev", role: "developer", emailVerifiedAt: new Date() });
  const recruiter = new User({ name: "Ravi Recruiter", email: "ravi@networkhire.dev", role: "recruiter", emailVerifiedAt: new Date() });
  const admin = new User({ name: "Ada Admin", email: "admin@networkhire.dev", role: "admin", emailVerifiedAt: new Date() });
  await Promise.all([developer.setPassword("Password123!"), recruiter.setPassword("Password123!"), admin.setPassword("Password123!")]);
  await User.insertMany([developer, recruiter, admin]);

  await Profile.insertMany([
    {
      user: developer.id,
      headline: "MERN developer building reliable product experiences",
      bio: "Open source contributor with React, Node.js, MongoDB, and cloud delivery experience.",
      skills: ["React", "Node.js", "MongoDB", "Socket.io", "Tailwind CSS"],
      github: "https://github.com/example",
      portfolio: "https://example.dev",
      featuredProjects: [{ title: "Job match engine", summary: "Skill-based recommendations", skills: ["React", "Node.js"] }]
    },
    { user: recruiter.id, headline: "Technical recruiter for product engineering teams", skills: ["Hiring", "Talent analytics"] },
    { user: admin.id, headline: "Platform operations" }
  ]);

  const company = await Company.create({
    name: "Northstar Labs",
    slug: "northstar-labs",
    description: "Developer tooling and AI workflow products.",
    website: "https://example.com",
    locations: ["Remote", "Bengaluru"],
    owner: recruiter.id
  });
  const jobs = await Job.insertMany([
    {
      title: "MERN Product Engineer",
      description: "Build job discovery, profile, feed, and recruiter workflow features with careful APIs and accessible React UI.",
      recruiter: recruiter.id,
      company: company.id,
      workplace: "remote",
      type: "full-time",
      level: "mid",
      skills: ["React", "Express", "MongoDB"],
      salary: { min: 70000, max: 110000, currency: "USD" },
      location: "Remote"
    },
    {
      title: "Frontend Engineering Intern",
      description: "Ship polished dashboard experiences and learn production React patterns with a supportive product engineering group.",
      recruiter: recruiter.id,
      company: company.id,
      workplace: "hybrid",
      type: "internship",
      level: "entry",
      skills: ["React", "Tailwind CSS"],
      salary: { min: 1800, max: 2600, currency: "USD" },
      location: "Bengaluru"
    }
  ]);
  await Post.create({ author: developer.id, body: "Shipped a Socket.io chat prototype and documented the tradeoffs today.", kind: "text", likes: [recruiter.id] });
  await Application.create({ job: jobs[0].id, applicant: developer.id, coverLetter: "I have shipped similar MERN workflows.", status: "screening" });
  await Connection.create({ requester: developer.id, recipient: recruiter.id, status: "accepted" });
  logger.info("Seed complete: maya@networkhire.dev, ravi@networkhire.dev, admin@networkhire.dev use Password123!");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  logger.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
