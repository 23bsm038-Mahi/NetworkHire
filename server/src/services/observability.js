import { randomUUID } from "node:crypto";
import * as Sentry from "@sentry/node";
import { trace } from "@opentelemetry/api";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const metrics = {
  startedAt: new Date(),
  requests: 0,
  failures: 0,
  latencyTotalMs: 0,
  slowest: []
};
let telemetryStarted = false;

export function initMonitoring() {
  if (env.SENTRY_DSN) {
    Sentry.init({
      dsn: env.SENTRY_DSN,
      environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV,
      sendDefaultPii: false,
      tracesSampleRate: env.NODE_ENV === "production" ? 0.1 : 1
    });
  }
  if (env.OTEL_EXPORTER_OTLP_ENDPOINT && !telemetryStarted) {
    const sdk = new NodeSDK({
      serviceName: env.OTEL_SERVICE_NAME,
      traceExporter: new OTLPTraceExporter({ url: `${env.OTEL_EXPORTER_OTLP_ENDPOINT.replace(/\/$/, "")}/v1/traces` }),
      instrumentations: [getNodeAutoInstrumentations()]
    });
    sdk.start();
    telemetryStarted = true;
    process.once("SIGTERM", () => sdk.shutdown().catch((error) => logger.error(error)));
  }
}

function recordSlowRequest(item) {
  metrics.slowest = [...metrics.slowest, item].sort((left, right) => right.durationMs - left.durationMs).slice(0, 12);
}

export function requestMonitoring(req, res, next) {
  req.id = req.headers["x-request-id"] || randomUUID();
  res.setHeader("x-request-id", req.id);
  const start = performance.now();
  const span = trace.getTracer("networkhire-api").startSpan(`${req.method} ${req.route?.path || req.path}`);
  span.setAttribute("http.request_id", req.id);
  res.on("finish", () => {
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    metrics.requests += 1;
    metrics.latencyTotalMs += durationMs;
    if (res.statusCode >= 500) metrics.failures += 1;
    if (durationMs >= 400) recordSlowRequest({ method: req.method, path: req.path, status: res.statusCode, durationMs, at: new Date() });
    span.setAttributes({ "http.response.status_code": res.statusCode, "http.server.duration_ms": durationMs });
    span.end();
  });
  next();
}

export function captureError(error, req) {
  if (env.SENTRY_DSN) {
    Sentry.withScope((scope) => {
      scope.setTag("request_id", req?.id);
      scope.setContext("request", { path: req?.path, method: req?.method });
      Sentry.captureException(error);
    });
  }
}

export function monitoringSnapshot() {
  return {
    uptimeSeconds: Math.round((Date.now() - metrics.startedAt.getTime()) / 1000),
    traffic: metrics.requests,
    serverErrors: metrics.failures,
    averageLatencyMs: metrics.requests ? Math.round(metrics.latencyTotalMs / metrics.requests) : 0,
    slowest: metrics.slowest
  };
}
