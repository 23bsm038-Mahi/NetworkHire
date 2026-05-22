import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { connectRedis } from "../config/redis.js";
import { runDeploymentVerification } from "../services/deploymentVerification.js";
import { logger } from "../utils/logger.js";

async function verify() {
  await connectDatabase();
  await connectRedis();
  const report = await runDeploymentVerification({ liveAi: process.env.VERIFY_AI_LIVE === "true" });
  console.log(JSON.stringify(report, null, 2));
  await mongoose.disconnect();
  process.exitCode = report.ok ? 0 : 1;
}

verify().catch(async (error) => {
  logger.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
