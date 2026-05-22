import { z } from "zod";
import { Comment, Connection, Post, Profile, User } from "../models/index.js";
import { ApiError, asyncHandler, pageOptions } from "../utils/api.js";
import { notify } from "../services/notifications.js";

export const feed = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pageOptions(req.query);
  const [items, total] = await Promise.all([
    Post.find().populate("author", "name avatar role").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments()
  ]);
  res.json({ items, total, page });
});

export const createPost = asyncHandler(async (req, res) => {
  const input = z.object({
    body: z.string().min(1).max(5000),
    kind: z.enum(["text", "image", "code"]).default("text"),
    image: z.string().url().optional(),
    code: z.object({ language: z.string(), snippet: z.string() }).optional()
  }).parse(req.body);
  res.status(201).json(await Post.create({ ...input, author: req.user.id }));
});

export const togglePostAction = asyncHandler(async (req, res) => {
  const field = { like: "likes", share: "shares", save: "savedPosts" }[req.params.action];
  if (!field) throw new ApiError(404, "Unknown post action");
  const model = field === "savedPosts" ? User : Post;
  const target = field === "savedPosts" ? req.user.id : req.params.id;
  const document = await model.findById(target);
  if (!document) throw new ApiError(404, "Post not found");
  const values = document[field].map(String);
  const value = req.params.action === "save" ? req.params.id : req.user.id;
  document[field] = values.includes(value)
    ? document[field].filter((id) => String(id) !== value)
    : [...document[field], value];
  await document.save();
  res.json(document);
});

export const comment = asyncHandler(async (req, res) => {
  const { body } = z.object({ body: z.string().min(1).max(1200) }).parse(req.body);
  const item = await Comment.create({ post: req.params.id, author: req.user.id, body });
  await Post.updateOne({ _id: req.params.id }, { $inc: { commentsCount: 1 } });
  res.status(201).json(await item.populate("author", "name avatar"));
});

export const comments = asyncHandler(async (req, res) => {
  res.json(await Comment.find({ post: req.params.id }).populate("author", "name avatar").sort({ createdAt: 1 }));
});

export const savedPosts = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate({
    path: "savedPosts",
    populate: { path: "author", select: "name avatar role" }
  });
  res.json(user.savedPosts.reverse());
});

export const connect = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id) throw new ApiError(422, "Cannot connect to yourself");
  const connection = await Connection.create({ requester: req.user.id, recipient: req.params.userId });
  await notify({
    user: req.params.userId,
    actor: req.user.id,
    type: "connection",
    title: "Connection request",
    body: `${req.user.name} wants to connect`,
    link: "/network"
  });
  res.status(201).json(connection);
});

export const answerConnection = asyncHandler(async (req, res) => {
  const status = z.enum(["accepted", "rejected"]).parse(req.body.status);
  const connection = await Connection.findOne({ _id: req.params.id, recipient: req.user.id });
  if (!connection) throw new ApiError(404, "Connection request not found");
  connection.status = status;
  await connection.save();
  res.json(connection);
});

export const follow = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id) throw new ApiError(422, "Cannot follow yourself");
  const connection = await Connection.findOneAndUpdate(
    { requester: req.user.id, recipient: req.params.userId },
    { status: "following" },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  res.status(201).json(connection);
});

export const followers = asyncHandler(async (req, res) => {
  const [followersRows, followingRows] = await Promise.all([
    Connection.find({ recipient: req.user.id, status: { $in: ["following", "accepted"] } }).populate("requester", "name avatar role"),
    Connection.find({ requester: req.user.id, status: { $in: ["following", "accepted"] } }).populate("recipient", "name avatar role")
  ]);
  res.json({ followers: followersRows, following: followingRows });
});

export const suggestedConnections = asyncHandler(async (req, res) => {
  const me = await Profile.findOne({ user: req.user.id }).select("skills");
  const existing = await Connection.find({
    $or: [{ requester: req.user.id }, { recipient: req.user.id }]
  }).select("requester recipient");
  const excluded = new Set([req.user.id, ...existing.flatMap((item) => [String(item.requester), String(item.recipient)])]);
  const profiles = await Profile.find({
    user: { $nin: [...excluded] },
    ...(me?.skills?.length ? { skills: { $in: me.skills } } : {})
  }).populate("user", "name avatar role").limit(8);
  res.json(profiles.map((profile) => ({
    profile,
    sharedSkills: profile.skills.filter((skill) => me?.skills?.includes(skill)).slice(0, 4)
  })));
});

export const network = asyncHandler(async (req, res) => {
  const rows = await Connection.find({
    $or: [{ requester: req.user.id }, { recipient: req.user.id }]
  }).populate("requester recipient", "name avatar role");
  const accepted = rows.filter((item) => item.status === "accepted");
  const myPeerIds = accepted.map((item) => String(item.requester._id) === req.user.id ? item.recipient._id : item.requester._id);
  const peers = await Promise.all(myPeerIds.map(async (peerId) => {
    const peerConnections = await Connection.find({
      status: "accepted",
      $or: [{ requester: peerId }, { recipient: peerId }]
    }).select("requester recipient");
    const peerIds = peerConnections.map((item) => String(item.requester) === String(peerId) ? String(item.recipient) : String(item.requester));
    return { peerId: String(peerId), mutualConnections: myPeerIds.filter((id) => peerIds.includes(String(id))).length };
  }));
  const acceptedWithMutuals = accepted.map((connection) => {
    const peerId = String(connection.requester._id) === req.user.id ? String(connection.recipient._id) : String(connection.requester._id);
    return { connection, mutualConnections: peers.find((item) => item.peerId === peerId)?.mutualConnections || 0 };
  });
  res.json({ connections: rows, accepted: acceptedWithMutuals });
});
