import assert from "node:assert/strict";
import test from "node:test";
import { analyzeResumeText } from "../src/services/resume.js";

test("resume pipeline extracts recruiter-facing sections and ATS signals", () => {
  const analysis = analyzeResumeText(`Maya Developer
maya@example.dev

Skills
React, Node.js, MongoDB, Docker

Experience
Shipped a platform that reduced review time by 35%.

Projects
Job match engine

Education
B.Tech Computer Science

Certifications
AWS Cloud Practitioner`, "fixture");

  assert.ok(analysis.score >= 70);
  assert.deepEqual(analysis.skills.slice(0, 4), ["React", "Node.js", "MongoDB", "Docker"]);
  assert.equal(analysis.sections.projects[0], "Job match engine");
  assert.equal(analysis.source, "fixture");
  assert.equal(analysis.ats.checks.every((check) => typeof check.passed === "boolean"), true);
});
