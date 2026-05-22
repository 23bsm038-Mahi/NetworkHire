import multer from "multer";
import { ApiError } from "../utils/api.js";

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (_req, file, done) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain"
    ];
    done(allowed.includes(file.mimetype) ? null : new ApiError(415, "Unsupported upload type"), true);
  }
});
