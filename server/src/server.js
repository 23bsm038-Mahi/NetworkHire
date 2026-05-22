import http from "node:http";
import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { env } from "./config/env.js";
import { createSocketServer } from "./services/socket.js";
import { logger } from "./utils/logger.js";
import { initMonitoring } from "./services/observability.js";

const server = http.createServer(app);
createSocketServer(server);

async function start() {
  initMonitoring();
  await connectDatabase();
  await connectRedis();
  server.listen(env.PORT, () => logger.info(`API listening on ${env.PORT}`));
}

start().catch((error) => {
  logger.error(error);
  process.exit(1);
});
