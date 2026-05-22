import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import request from "supertest";

const testUri = process.env.TEST_MONGODB_URI;
let app;
let mongoose;
let User;
let Profile;

function csrf(response) {
  return response.headers["set-cookie"]?.find((cookie) => cookie.startsWith("csrfToken="))?.split(";")[0].slice("csrfToken=".length);
}

async function createUser({ email, role }) {
  const user = new User({ name: `${role} tester`, email, role, emailVerifiedAt: new Date() });
  await user.setPassword("Password123!");
  await user.save();
  await Profile.create({ user: user.id, headline: `${role} profile` });
  return user;
}

before(async () => {
  if (!testUri) return;
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = testUri;
  ({ default: mongoose } = await import("mongoose"));
  ({ app } = await import("../src/app.js"));
  ({ User, Profile } = await import("../src/models/index.js"));
  await mongoose.connect(testUri);
  await mongoose.connection.db.dropDatabase();
});

after(async () => {
  if (mongoose?.connection.readyState) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
});

test("auth, profile, jobs, upload guard, and admin moderation integrate", { skip: !testUri }, async () => {
  const developer = await createUser({ email: "developer@test.dev", role: "developer" });
  const recruiter = await createUser({ email: "recruiter@test.dev", role: "recruiter" });
  const admin = await createUser({ email: "admin@test.dev", role: "admin" });
  const developerAgent = request.agent(app);
  const recruiterAgent = request.agent(app);
  const adminAgent = request.agent(app);

  const devLogin = await developerAgent.post("/api/auth/login").send({ email: developer.email, password: "Password123!" }).expect(200);
  const recruiterLogin = await recruiterAgent.post("/api/auth/login").send({ email: recruiter.email, password: "Password123!" }).expect(200);
  const adminLogin = await adminAgent.post("/api/auth/login").send({ email: admin.email, password: "Password123!" }).expect(200);
  const devCsrf = csrf(devLogin);
  const recruiterCsrf = csrf(recruiterLogin);
  const adminCsrf = csrf(adminLogin);

  await developerAgent.patch("/api/profiles/me").set("x-csrf-token", devCsrf).send({ skills: ["React", "Node.js"], bio: "Developer bio" }).expect(200);
  const company = await recruiterAgent.post("/api/companies").set("x-csrf-token", recruiterCsrf).send({ name: "Test Labs", slug: "test-labs" }).expect(201);
  const job = await recruiterAgent.post("/api/jobs").set("x-csrf-token", recruiterCsrf).send({
    title: "React Engineer",
    description: "Build reliable job portal workflows and ship polished product experiences.",
    company: company.body._id,
    type: "full-time",
    skills: ["React"]
  }).expect(201);
  const application = await developerAgent.post(`/api/jobs/${job.body._id}/apply`).set("x-csrf-token", devCsrf).send({ coverLetter: "I ship readable systems." }).expect(201);
  await recruiterAgent.patch(`/api/jobs/applications/${application.body._id}/status`).set("x-csrf-token", recruiterCsrf).send({ status: "screening" }).expect(200);
  await developerAgent.post("/api/resumes/analyze").set("x-csrf-token", devCsrf).attach("file", Buffer.from("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"), "resume.txt").expect(422);
  const moderated = await adminAgent.patch(`/api/admin/users/${developer.id}`).set("x-csrf-token", adminCsrf).send({ moderationStatus: "suspended" }).expect(200);
  assert.equal(moderated.body.isActive, false);
});
