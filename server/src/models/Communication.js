import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true },
    seenAt: Date
  },
  { timestamps: true }
);
messageSchema.index({ sender: 1, recipient: 1, createdAt: -1 });

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: {
      type: String,
      enum: ["connection", "job-match", "message", "application", "system"],
      required: true
    },
    title: String,
    body: String,
    link: String,
    readAt: Date
  },
  { timestamps: true }
);

export const Message = mongoose.model("Message", messageSchema);
export const Notification = mongoose.model("Notification", notificationSchema);
