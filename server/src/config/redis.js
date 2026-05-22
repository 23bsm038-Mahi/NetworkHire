import Redis from "ioredis";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

let redis;

export function getRedis() {
  if (!env.REDIS_URL) return null;
  if (!redis) {
    redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
    redis.on("error", (error) => logger.warn(`Redis unavailable: ${error.message}`));
  }
  return redis;
}

export async function connectRedis() {
  const client = getRedis();
  if (!client) return null;
  if (client.status === "wait") await client.connect();
  return client;
}
