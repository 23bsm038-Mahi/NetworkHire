import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    website: String,
    logo: String,
    locations: [String],
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
  },
  { timestamps: true }
);
schema.index({ name: "text", description: "text" });

export const Company = mongoose.model("Company", schema);
