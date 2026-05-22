import mongoose from "mongoose";

const entry = new mongoose.Schema(
  { title: String, organization: String, startDate: Date, endDate: Date, description: String },
  { _id: false }
);
const project = new mongoose.Schema(
  { title: String, summary: String, repoUrl: String, liveUrl: String, skills: [String], image: String },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, required: true },
    headline: String,
    bio: String,
    coverPhoto: String,
    location: String,
    skills: [String],
    experience: [entry],
    education: [entry],
    certifications: [entry],
    github: String,
    portfolio: String,
    resume: String,
    resumeText: String,
    resumeSkills: [String],
    resumeSections: mongoose.Schema.Types.Mixed,
    resumeAnalyses: [{
      score: Number,
      summary: String,
      skills: [String],
      sections: mongoose.Schema.Types.Mixed,
      ats: mongoose.Schema.Types.Mixed,
      source: String,
      createdAt: { type: Date, default: Date.now }
    }],
    socialLinks: { linkedin: String, x: String, website: String },
    featuredProjects: [project],
    views: { type: Number, default: 0 },
    openToWork: { type: Boolean, default: true }
  },
  { timestamps: true }
);
schema.index({ headline: "text", bio: "text", skills: "text" });
schema.index({ user: 1, updatedAt: -1 });

export const Profile = mongoose.model("Profile", schema);
