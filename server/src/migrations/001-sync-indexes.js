import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import * as models from "../models/index.js";
import { logger } from "../utils/logger.js";

async function migrate() {
  await connectDatabase();
  await Promise.all(Object.values(models)
    .filter((model) => typeof model.syncIndexes === "function")
    .map((model) => model.syncIndexes()));
  logger.info("Migration 001 complete: indexes synchronized");
  await mongoose.disconnect();
}

migrate().catch(async (error) => {
  logger.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
