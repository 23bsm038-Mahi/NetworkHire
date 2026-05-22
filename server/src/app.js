import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import compression from "compression";
import mongoSanitize from "express-mongo-sanitize";
import routes from "./routes/index.js";
import { env } from "./config/env.js";
import { apiLimiter, sanitizeBody } from "./middlewares/security.js";
import { csrfProtection } from "./middlewares/csrf.js";
import { errorHandler, notFound } from "./middlewares/errors.js";
import { requestMonitoring } from "./services/observability.js";
import { readinessSnapshot } from "./services/deploymentVerification.js";

export const app = express();
app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", env.CLIENT_URL],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(compression());
app.use(requestMonitoring);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(sanitizeBody);
app.use(csrfProtection);
app.get("/health", (_req, res) => res.json({ ok: true, service: "networkhire-api" }));
app.get("/health/ready", async (_req, res, next) => {
  try {
    const readiness = await readinessSnapshot();
    res.status(readiness.ok ? 200 : 503).json({ service: "networkhire-api", ...readiness });
  } catch (error) {
    next(error);
  }
});
app.use("/api", apiLimiter, routes);
app.use(notFound);
app.use(errorHandler);
