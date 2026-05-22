import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError, asyncHandler } from "../utils/api.js";
import { User } from "../models/User.js";

export const protect = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : req.cookies.accessToken;
  if (!token) throw new ApiError(401, "Authentication required");

  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  req.user = await User.findById(payload.sub).select("-passwordHash -refreshTokenHash");
  if (!req.user || !req.user.isActive || req.user.moderationStatus !== "active") {
    throw new ApiError(401, "Session is no longer valid");
  }
  next();
});

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new ApiError(403, "Insufficient permissions"));
