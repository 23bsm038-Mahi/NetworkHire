import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resume: String,
    coverLetter: String,
    status: {
      type: String,
      enum: ["applied", "screening", "interview", "offer", "hired", "rejected"],
      default: "applied"
    },
    shortlistedAt: Date,
    score: Number,
    pipelineNotes: [{ author: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, note: String, at: Date }]
  },
  { timestamps: true }
);
schema.index({ job: 1, applicant: 1 }, { unique: true });

export const Application = mongoose.model("Application", schema);
