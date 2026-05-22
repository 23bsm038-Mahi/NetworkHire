import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5000),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  MONGODB_URI: z.string().default("mongodb://127.0.0.1:27017/networkhire"),
  REDIS_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16).default("development-access-secret-change-me"),
  JWT_REFRESH_SECRET: z.string().min(16).default("development-refresh-secret-change-me"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("7d"),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  COOKIE_DOMAIN: z.string().optional(),
  CDN_BASE_URL: z.string().url().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("NetworkHire <no-reply@networkhire.dev>"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  AI_PROVIDER: z.enum(["openai", "gemini"]).default("openai"),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4.1-mini"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.0-flash"),
  CLAMAV_HOST: z.string().optional(),
  CLAMAV_PORT: z.coerce.number().default(3310),
  CLAMAV_TIMEOUT_MS: z.coerce.number().default(10000),
  CLAMAV_REQUIRED: z.enum(["true", "false"]).optional(),
  UPLOAD_QUARANTINE_DIR: z.string().default("./var/quarantine"),
  SENTRY_DSN: z.string().optional(),
  SENTRY_ENVIRONMENT: z.string().optional(),
  OTEL_SERVICE_NAME: z.string().default("networkhire-api"),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().optional(),
  OCR_ENABLED: z.enum(["true", "false"]).default("true")
});

export const env = schema.parse(process.env);
export const isProduction = env.NODE_ENV === "production";
export const useSecureCookies = env.COOKIE_SECURE ? env.COOKIE_SECURE === "true" : isProduction;
export const requireClamAv = env.CLAMAV_REQUIRED ? env.CLAMAV_REQUIRED === "true" : isProduction;
