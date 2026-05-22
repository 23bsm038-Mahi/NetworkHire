import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ["developer", "recruiter", "admin"], default: "developer" },
    avatar: String,
    googleId: String,
    emailVerifiedAt: Date,
    emailVerifyTokenHash: String,
    passwordResetTokenHash: String,
    passwordResetExpiresAt: Date,
    refreshTokenHash: { type: String, select: false },
    isActive: { type: Boolean, default: true },
    moderationStatus: { type: String, enum: ["active", "suspended", "banned"], default: "active" },
    moderationReason: String,
    moderatedAt: Date,
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }]
  },
  { timestamps: true }
);
schema.index({ role: 1, isActive: 1, moderationStatus: 1 });

schema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 12);
};
schema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash || "");
};

export const User = mongoose.model("User", schema);
