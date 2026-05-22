import mongoose from "mongoose";
import { cloudinary } from "../config/cloudinary.js";
import { env, isProduction, requireClamAv, useSecureCookies } from "../config/env.js";
import { connectRedis, getRedis } from "../config/redis.js";
import { runCareerAi } from "./ai.js";
import { clamAvHealth } from "./malware.js";
import { verifyMailTransport } from "./mailer.js";

function pass(name, detail) {
  return { name, status: "PASS", detail };
}

function fail(name, detail) {
  return { name, status: "FAIL", detail };
}

function skip(name, detail) {
  return { name, status: "FAIL", detail: `${detail}. Verification requires production configuration.` };
}

function configChecks() {
  const clientIsHttps = /^https:\/\//.test(env.CLIENT_URL);
  return [
    isProduction ? pass("NODE_ENV", "Production mode enabled") : fail("NODE_ENV", "NODE_ENV is not production"),
    clientIsHttps ? pass("CLIENT_URL", "Frontend origin is HTTPS") : fail("CLIENT_URL", "CLIENT_URL is not an HTTPS production origin"),
    useSecureCookies ? pass("COOKIE_SECURE", "Secure cookies enabled") : fail("COOKIE_SECURE", "Secure cookies are disabled"),
    env.GOOGLE_CLIENT_ID ? pass("Google OAuth config", "Server client ID present") : skip("Google OAuth config", "GOOGLE_CLIENT_ID is missing"),
    env.SENTRY_DSN ? pass("Sentry config", "Backend DSN present") : skip("Sentry config", "SENTRY_DSN is missing"),
    env.OTEL_EXPORTER_OTLP_ENDPOINT ? pass("OTEL config", "OTLP endpoint present") : skip("OTEL config", "OTEL_EXPORTER_OTLP_ENDPOINT is missing"),
    requireClamAv ? pass("ClamAV policy", "Uploads require antivirus scans") : fail("ClamAV policy", "CLAMAV_REQUIRED is not enabled")
  ];
}

async function mongoCheck() {
  if (mongoose.connection.readyState !== 1) return fail("MongoDB", "No active MongoDB connection");
  await mongoose.connection.db.admin().ping();
  return pass("MongoDB", env.MONGODB_URI.startsWith("mongodb+srv://") ? "Atlas-style SRV connection pinged" : "MongoDB pinged");
}

async function redisCheck() {
  if (!env.REDIS_URL) return skip("Redis", "REDIS_URL is missing");
  const redis = await connectRedis();
  await redis.ping();
  return pass("Redis", "Redis ping returned successfully");
}

async function cloudinaryCheck() {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return skip("Cloudinary", "Cloudinary credentials are incomplete");
  }
  await cloudinary.api.ping();
  return pass("Cloudinary", "Cloudinary admin ping authenticated");
}

async function smtpCheck() {
  const result = await verifyMailTransport();
  return result.ok ? pass("SMTP", result.message) : skip("SMTP", result.message);
}

async function clamAvCheck() {
  const result = await clamAvHealth();
  return result.ok ? pass("ClamAV", result.message) : fail("ClamAV", result.message);
}

async function aiCheck({ liveAi = false } = {}) {
  const configured = env.AI_PROVIDER === "gemini" ? env.GEMINI_API_KEY : env.OPENAI_API_KEY;
  if (!configured) return skip("AI API", `${env.AI_PROVIDER} API key is missing`);
  if (!liveAi) return pass("AI API config", `${env.AI_PROVIDER} key is present; set VERIFY_AI_LIVE=true for a live workflow call`);
  await runCareerAi("career-suggestion", "Production verification candidate with React, Node.js, jobs, and recruiter dashboard experience.");
  return pass("AI API", `${env.AI_PROVIDER} workflow call returned`);
}

async function guarded(check) {
  try {
    return await check();
  } catch (error) {
    return fail(error.checkName || check.name || "Provider", error.message);
  }
}

export async function runDeploymentVerification(options = {}) {
  const checks = [
    ...configChecks(),
    await guarded(mongoCheck),
    await guarded(redisCheck),
    await guarded(cloudinaryCheck),
    await guarded(smtpCheck),
    await guarded(clamAvCheck),
    await guarded(() => aiCheck(options))
  ];
  const summary = checks.reduce((counts, check) => ({ ...counts, [check.status]: (counts[check.status] || 0) + 1 }), {});
  return { ok: !summary.FAIL, summary, checks };
}

export async function readinessSnapshot() {
  const redis = getRedis();
  const mongoReady = mongoose.connection.readyState === 1;
  return {
    ok: mongoReady && (!env.REDIS_URL || redis?.status === "ready"),
    mongo: mongoReady ? "ready" : "not-ready",
    redis: !env.REDIS_URL ? "disabled" : redis?.status || "not-connected",
    scanningRequired: requireClamAv
  };
}
