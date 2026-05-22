import { ZodError } from "zod";
import { logger } from "../utils/logger.js";
import { ApiError } from "../utils/api.js";
import { captureError } from "../services/observability.js";

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
}

export function errorHandler(error, req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(422).json({ message: "Validation failed", issues: error.issues });
  }
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    logger.error(error);
    captureError(error, req);
  }
  return res.status(statusCode).json({
    message: error.message || "Internal server error",
    details: error.details,
    stack: process.env.NODE_ENV === "development" ? error.stack : undefined
  });
}
