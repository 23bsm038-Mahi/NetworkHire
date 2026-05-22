import { AuditLog } from "../models/index.js";
import { logger } from "../utils/logger.js";

export async function audit(req, action, input = {}) {
  try {
    await AuditLog.create({
      actor: input.actor || req.user?.id,
      action,
      entityType: input.entityType,
      entity: input.entity,
      status: input.status || "success",
      metadata: input.metadata,
      ip: req.ip,
      userAgent: req.get("user-agent")
    });
  } catch (error) {
    logger.warn(`Audit write failed for ${action}: ${error.message}`);
  }
}
