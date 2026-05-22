import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    workplace: { type: String, enum: ["remote", "hybrid", "onsite"], default: "remote" },
    type: { type: String, enum: ["internship", "full-time", "part-time", "contract"], required: true },
    level: { type: String, enum: ["entry", "mid", "senior", "lead"], default: "entry" },
    skills: [String],
    salary: { min: Number, max: Number, currency: { type: String, default: "USD" } },
    location: String,
    status: { type: String, enum: ["draft", "open", "closed"], default: "open" },
    applicationDeadline: Date,
    applicantsCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);
schema.index({ title: "text", description: "text", skills: "text" });

export const Job = mongoose.model("Job", schema);
