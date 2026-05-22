import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api.js";

const prompts = {
  "resume-review": "Review this resume for clarity, impact, missing metrics, and recruiter readability.",
  "ats-check": "Score ATS compatibility from 0 to 100, list keyword gaps, formatting risks, and fixes.",
  "job-recommendation": "Recommend matching roles and explain skill-to-role evidence.",
  "cover-letter": "Write a concise, specific cover letter based on the profile and target job.",
  "skill-gap": "Compare candidate skills with the target job and produce a prioritized learning plan.",
  "career-suggestion": "Suggest realistic next career steps with strengths, risks, and a 30 day action plan."
};

function systemPrompt(task) {
  return [
    "You are a hiring assistant for a professional job portal.",
    "Be specific, concise, fair, and do not invent candidate facts.",
    "Return markdown with headings and actionable bullets.",
    prompts[task]
  ].join(" ");
}

async function openaiResponse(task, context) {
  if (!env.OPENAI_API_KEY) throw new ApiError(503, "OPENAI_API_KEY is not configured");
  const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  const response = await client.responses.create({
    model: env.OPENAI_MODEL,
    input: [
      { role: "system", content: systemPrompt(task) },
      { role: "user", content: context }
    ]
  });
  return response.output_text;
}

async function geminiResponse(task, context) {
  if (!env.GEMINI_API_KEY) throw new ApiError(503, "GEMINI_API_KEY is not configured");
  const model = new GoogleGenerativeAI(env.GEMINI_API_KEY).getGenerativeModel({
    model: env.GEMINI_MODEL
  });
  const response = await model.generateContent(`${systemPrompt(task)}\n\n${context}`);
  return response.response.text();
}

export async function runCareerAi(task, context) {
  if (!prompts[task]) throw new ApiError(404, "Unknown AI workflow");
  if (!context || context.length < 20) throw new ApiError(422, "Add more profile, resume, or job context");
  return env.AI_PROVIDER === "gemini"
    ? geminiResponse(task, context)
    : openaiResponse(task, context);
}
