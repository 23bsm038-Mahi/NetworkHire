import mongoose from "mongoose";

const analyticsSchema = new mongoose.Schema(
  {
    subjectType: { type: String, enum: ["user", "job", "company", "platform"], required: true },
    subject: mongoose.Schema.Types.ObjectId,
    event: { type: String, required: true },
    value: { type: Number, default: 1 },
    metadata: mongoose.Schema.Types.Mixed
  },
  { timestamps: true }
);

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    category: { type: String, enum: ["report", "feedback", "abuse"], default: "feedback" },
    message: { type: String, required: true },
    status: { type: String, enum: ["open", "reviewing", "resolved"], default: "open" },
    resolution: String,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolvedAt: Date
  },
  { timestamps: true }
);
feedbackSchema.index({ status: 1, createdAt: -1 });

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true },
    entityType: String,
    entity: mongoose.Schema.Types.ObjectId,
    ip: String,
    userAgent: String,
    status: { type: String, enum: ["success", "denied", "failed"], default: "success" },
    metadata: mongoose.Schema.Types.Mixed
  },
  { timestamps: true }
);
auditLogSchema.index({ createdAt: -1, action: 1 });

const uploadScanSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    filename: String,
    mimeType: String,
    size: Number,
    sha256: String,
    scanner: String,
    verdict: { type: String, enum: ["clean", "infected", "blocked", "unavailable"], required: true },
    signature: String,
    quarantinePath: String,
    requestId: String,
    metadata: mongoose.Schema.Types.Mixed
  },
  { timestamps: true }
);
uploadScanSchema.index({ createdAt: -1, verdict: 1 });

export const Analytics = mongoose.model("Analytics", analyticsSchema);
export const Feedback = mongoose.model("Feedback", feedbackSchema);
export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
export const UploadScan = mongoose.model("UploadScan", uploadScanSchema);
