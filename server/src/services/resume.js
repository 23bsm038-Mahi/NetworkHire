import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { createWorker } from "tesseract.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const skillCatalog = [
  "React", "Node.js", "Express", "MongoDB", "TypeScript", "JavaScript", "Python",
  "Docker", "Redis", "AWS", "Azure", "GCP", "Socket.io", "Tailwind CSS", "GraphQL",
  "Java", "SQL", "PostgreSQL", "Kubernetes", "CI/CD", "REST", "Machine Learning"
];
const sectionLabels = {
  skills: /^(technical )?skills?$/i,
  experience: /^(work |professional )?experience$/i,
  education: /^education$/i,
  projects: /^(featured )?projects?$/i,
  certifications: /^(licenses? (and|&) )?certifications?$/i
};

function cleanText(text) {
  return String(text || "")
    .replace(/\u0000/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .slice(0, 60000)
    .trim();
}

async function parsePdf(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const text = cleanText(result.text);
    if (text.length > 80 || env.OCR_ENABLED !== "true") return { text, source: "pdf" };
    const screenshot = await parser.getScreenshot({ first: 2, desiredWidth: 1400, imageDataUrl: false });
    return { text: await ocrBuffers(screenshot.pages.map((page) => page.data)), source: "pdf-ocr" };
  } finally {
    await parser.destroy();
  }
}

async function ocrBuffers(buffers) {
  const worker = await createWorker("eng");
  try {
    const results = await Promise.all(buffers.filter(Boolean).map((buffer) => worker.recognize(buffer)));
    return cleanText(results.map((result) => result.data.text).join("\n"));
  } finally {
    await worker.terminate();
  }
}

function fallbackText(buffer) {
  return cleanText(buffer.toString("latin1").replace(/[^\x20-\x7E\r\n]+/g, " "));
}

export async function extractResumeText(file, providedText) {
  if (providedText?.trim()) return { text: cleanText(providedText), source: "pasted-text" };
  if (!file) return { text: "", source: "empty" };
  if (file.mimetype === "application/pdf") return parsePdf(file.buffer);
  if (file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return { text: cleanText(result.value), source: "docx" };
  }
  if (file.mimetype?.startsWith("image/") && env.OCR_ENABLED === "true") {
    return { text: await ocrBuffers([file.buffer]), source: "image-ocr" };
  }
  return { text: fallbackText(file.buffer), source: file.mimetype === "text/plain" ? "plain-text" : "binary-fallback" };
}

function extractSections(text) {
  const sections = { skills: [], experience: [], education: [], projects: [], certifications: [] };
  let current = null;
  for (const line of text.split("\n").map((item) => item.trim()).filter(Boolean)) {
    const matching = Object.entries(sectionLabels).find(([, pattern]) => pattern.test(line.replace(/:$/, "")));
    if (matching) {
      current = matching[0];
      continue;
    }
    if (current && sections[current].length < 18) sections[current].push(line);
  }
  return sections;
}

export function analyzeResumeText(text, source = "unknown") {
  const normalized = text.toLowerCase();
  const skills = skillCatalog.filter((skill) => normalized.includes(skill.toLowerCase()));
  const sections = extractSections(text);
  const checks = [
    [/\bexperience\b/i, "experience section"],
    [/\b(project|projects)\b/i, "project evidence"],
    [/\b(education|degree|university|college)\b/i, "education section"],
    [/\b(certification|certificate|license)\b/i, "certification signals"],
    [/\b\d+%|\b\d+\+|\b\d+x\b/i, "measurable impact"],
    [/\b(email|@)\b/i, "contact details"]
  ];
  const passed = checks.filter(([pattern]) => pattern.test(text));
  const sectionScore = Object.values(sections).filter((items) => items.length > 0).length * 4;
  const score = Math.min(100, Math.round((passed.length / checks.length) * 64 + Math.min(skills.length * 4, 24) + sectionScore));
  const ats = {
    checks: checks.map(([pattern, label]) => ({ label, passed: pattern.test(text) })),
    keywordCoverage: skills.length,
    wordCount: text.split(/\s+/).filter(Boolean).length
  };
  logger.debug({ source, score, skills: skills.length }, "Resume analysis complete");
  return {
    score,
    skills,
    sections,
    ats,
    source,
    summary: `${passed.length}/${checks.length} ATS structure checks passed. Skills detected: ${skills.join(", ") || "none yet"}.`,
    missing: checks.filter(([pattern]) => !pattern.test(text)).map(([, label]) => label)
  };
}
