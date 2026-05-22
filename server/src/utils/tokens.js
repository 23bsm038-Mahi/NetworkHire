import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env, isProduction, useSecureCookies } from "../config/env.js";

export const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("hex");

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL
  });
}

export function signRefreshToken(user) {
  return jwt.sign({ sub: user.id, type: "refresh" }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.REFRESH_TOKEN_TTL
  });
}

export function setRefreshCookie(res, refreshToken) {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: useSecureCookies,
    sameSite: isProduction ? "none" : "lax",
    domain: env.COOKIE_DOMAIN || undefined,
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export function setAccessCookie(res, accessToken) {
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: useSecureCookies,
    sameSite: isProduction ? "none" : "lax",
    domain: env.COOKIE_DOMAIN || undefined,
    path: "/",
    maxAge: 15 * 60 * 1000
  });
}

export function clearAuthCookies(res) {
  const base = {
    secure: useSecureCookies,
    sameSite: isProduction ? "none" : "lax",
    domain: env.COOKIE_DOMAIN || undefined
  };
  res.clearCookie("refreshToken", { ...base, path: "/api/auth" });
  res.clearCookie("accessToken", { ...base, path: "/" });
  res.clearCookie("csrfToken", { ...base, path: "/" });
}
