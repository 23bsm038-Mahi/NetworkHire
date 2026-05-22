import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { env } from "../config/env.js";
import { Profile, User } from "../models/index.js";
import { ApiError, asyncHandler } from "../utils/api.js";
import { clearAuthCookies, hashToken, randomToken, setAccessCookie, setRefreshCookie, signAccessToken, signRefreshToken } from "../utils/tokens.js";
import { setCsrfCookie } from "../middlewares/csrf.js";
import { audit } from "../services/audit.js";
import { sendAccountEmail } from "../services/mailer.js";

const credentials = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72)
});

async function issueSession(user, res) {
  const refreshToken = signRefreshToken(user);
  const accessToken = signAccessToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  setRefreshCookie(res, refreshToken);
  setAccessCookie(res, accessToken);
  setCsrfCookie(res);
  return accessToken;
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar };
}

export const register = asyncHandler(async (req, res) => {
  const input = credentials.extend({
    name: z.string().min(2).max(80),
    role: z.enum(["developer", "recruiter"]).default("developer")
  }).parse(req.body);
  if (await User.exists({ email: input.email })) throw new ApiError(409, "Email already registered");

  const verificationToken = randomToken();
  const user = new User({
    name: input.name,
    email: input.email,
    role: input.role,
    emailVerifyTokenHash: hashToken(verificationToken)
  });
  await user.setPassword(input.password);
  await user.save();
  await Profile.create({ user: user.id, headline: input.role === "recruiter" ? "Hiring talent" : "Open to opportunities" });
  await sendAccountEmail("verify", user, { href: `${env.CLIENT_URL}/verify-email?token=${verificationToken}` });
  await audit(req, "auth.register", { actor: user.id, entityType: "User", entity: user.id });
  res.status(201).json({ message: "Check your email to verify the account before login", verificationRequired: true });
});

export const login = asyncHandler(async (req, res) => {
  const input = credentials.parse(req.body);
  const user = await User.findOne({ email: input.email }).select("+passwordHash +refreshTokenHash");
  if (!user || !(await user.comparePassword(input.password))) {
    await audit(req, "auth.login", { status: "denied", metadata: { email: input.email } });
    throw new ApiError(401, "Invalid credentials");
  }
  if (!user.emailVerifiedAt) throw new ApiError(403, "Verify your email before login");
  await issueSession(user, res);
  await audit(req, "auth.login", { actor: user.id, entityType: "User", entity: user.id });
  res.json({ user: publicUser(user) });
});

export const googleLogin = asyncHandler(async (req, res) => {
  if (!env.GOOGLE_CLIENT_ID) throw new ApiError(503, "Google OAuth is not configured");
  const { credential, role } = z.object({
    credential: z.string().min(20),
    role: z.enum(["developer", "recruiter"]).optional()
  }).parse(req.body);
  const ticket = await new OAuth2Client(env.GOOGLE_CLIENT_ID).verifyIdToken({
    idToken: credential,
    audience: env.GOOGLE_CLIENT_ID
  });
  const payload = ticket.getPayload();
  if (!payload?.email) throw new ApiError(401, "Google account has no verified email");
  let user = await User.findOne({ email: payload.email }).select("+refreshTokenHash");
  if (!user) {
    user = await User.create({
      email: payload.email,
      name: payload.name || payload.email.split("@")[0],
      avatar: payload.picture,
      googleId: payload.sub,
      emailVerifiedAt: new Date(),
      role: role || "developer"
    });
    await Profile.create({ user: user.id, headline: "Building a professional network" });
  }
  await issueSession(user, res);
  await audit(req, "auth.google", { actor: user.id, entityType: "User", entity: user.id });
  res.json({ user: publicUser(user) });
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) throw new ApiError(401, "Refresh token missing");
  const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  if (!user || user.refreshTokenHash !== hashToken(refreshToken)) throw new ApiError(401, "Refresh token invalid");
  await issueSession(user, res);
  res.json({ user: publicUser(user) });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) await User.updateOne({ refreshTokenHash: hashToken(refreshToken) }, { $unset: { refreshTokenHash: 1 } });
  clearAuthCookies(res);
  await audit(req, "auth.logout");
  res.status(204).end();
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = z.object({ token: z.string() }).parse(req.body);
  const user = await User.findOne({ emailVerifyTokenHash: hashToken(token) });
  if (!user) throw new ApiError(400, "Verification link invalid");
  user.emailVerifiedAt = new Date();
  user.emailVerifyTokenHash = undefined;
  await user.save();
  await sendAccountEmail("welcome", user);
  await audit(req, "auth.verify-email", { actor: user.id, entityType: "User", entity: user.id });
  res.json({ message: "Email verified" });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const user = await User.findOne({ email });
  if (user) {
    const token = randomToken();
    user.passwordResetTokenHash = hashToken(token);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    await sendAccountEmail("reset", user, { href: `${env.CLIENT_URL}/reset-password?token=${token}` });
  }
  res.json({ message: "If that account exists, a reset email is on its way" });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = z.object({ token: z.string(), password: z.string().min(8).max(72) }).parse(req.body);
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() }
  });
  if (!user) throw new ApiError(400, "Reset link expired or invalid");
  await user.setPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  await audit(req, "auth.reset-password", { actor: user.id, entityType: "User", entity: user.id });
  res.json({ message: "Password updated" });
});

export const session = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});
