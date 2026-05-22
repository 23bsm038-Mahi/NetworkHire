import { Readable } from "node:stream";
import { cloudinary } from "../config/cloudinary.js";
import { ApiError } from "../utils/api.js";
import { scanUpload } from "./malware.js";
import { env } from "../config/env.js";

function cdnUrl(url) {
  if (!env.CDN_BASE_URL) return url;
  const source = new URL(url);
  return `${env.CDN_BASE_URL.replace(/\/$/, "")}${source.pathname}${source.search}`;
}

export async function uploadAsset(file, folder, context) {
  if (!file) throw new ApiError(400, "File is required");
  if (!cloudinary.config().cloud_name) throw new ApiError(503, "Cloudinary is not configured");
  await scanUpload(file, context);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `networkhire/${folder}`,
        resource_type: file.mimetype === "application/pdf" || file.mimetype.includes("wordprocessingml") ? "raw" : "image",
        transformation: file.mimetype.startsWith("image/") ? [
          { fetch_format: "auto", quality: "auto", width: 1800, crop: "limit" }
        ] : undefined
      },
      (error, result) => (error ? reject(error) : resolve(cdnUrl(result.secure_url)))
    );
    Readable.from(file.buffer).pipe(stream);
  });
}
