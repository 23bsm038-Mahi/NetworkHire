import crypto from "node:crypto";
import { env, isProduction, useSecureCookies } from "../config/env.js";
import { ApiError } from "../utils/api.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const unauthenticatedAuthPaths = new Set([
  "/api/auth/register",
  "/api/auth/login",
  "/api/auth/google",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/verify-email"
]);

function sign(raw) {
  return crypto.createHmac("sha256", env.JWT_REFRESH_SECRET).update(raw).digest("hex");
}

export function createCsrfToken() {
  const raw = crypto.randomBytes(24).toString("hex");
  return `${raw}.${sign(raw)}`;
}

export function setCsrfCookie(res) {
  const token = createCsrfToken();
  res.cookie("csrfToken", token, {
    httpOnly: false,
    secure: useSecureCookies,
    sameSite: isProduction ? "none" : "lax",
    domain: env.COOKIE_DOMAIN || undefined,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  return token;
}

function validSignedToken(token) {
  if (!token || !token.includes(".")) return false;
  const [raw, signature] = token.split(".");
  const expected = sign(raw);
  return signature?.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function csrfProtection(req, _res, next) {
  if (safeMethods.has(req.method) || unauthenticatedAuthPaths.has(req.originalUrl)) return next();
  if (!req.cookies.refreshToken && !req.cookies.accessToken) return next();
  const cookieToken = req.cookies.csrfToken;
  const headerToken = req.get("x-csrf-token");
  if (!cookieToken || cookieToken !== headerToken || !validSignedToken(cookieToken)) {
    return next(new ApiError(403, "CSRF token invalid"));
  }
  next();
}
