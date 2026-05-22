import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

function transport() {
  if (!env.SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined
  });
}

export async function verifyMailTransport() {
  const client = transport();
  if (!client) return { ok: false, skipped: true, message: "SMTP_HOST is not configured" };
  await client.verify();
  return { ok: true, message: "SMTP transporter authenticated" };
}

function escape(value) {
  return String(value || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function shell(title, body, action) {
  return `<main style="margin:0 auto;max-width:620px;background:#fff;color:#142032;font-family:Arial,sans-serif;padding:36px">
    <p style="font-weight:800;color:#3157d5">NetworkHire</p>
    <h1 style="font-size:26px">${escape(title)}</h1>
    <div style="font-size:16px;line-height:1.6">${body}</div>
    ${action ? `<p><a href="${escape(action.href)}" style="display:inline-block;background:#3157d5;color:#fff;padding:12px 18px;text-decoration:none;border-radius:6px">${escape(action.label)}</a></p>` : ""}
    <p style="border-top:1px solid #dbe2ee;padding-top:18px;color:#536174;font-size:13px">This message was sent for a NetworkHire account event.</p>
  </main>`;
}

const accountTemplates = {
  verify: (user, data) => ({
    subject: "Verify your NetworkHire email",
    html: shell("Verify your email", `<p>Hello ${escape(user.name)}, confirm this address before your hiring workspace is unlocked.</p>`, { href: data.href, label: "Verify email" })
  }),
  welcome: (user) => ({
    subject: "Welcome to NetworkHire",
    html: shell("Your profile is ready", `<p>Hello ${escape(user.name)}, build your profile, add projects, and apply with your stored resume.</p>`)
  }),
  reset: (user, data) => ({
    subject: "Reset your NetworkHire password",
    html: shell("Password reset requested", `<p>Hello ${escape(user.name)}, this link expires in 30 minutes. Ignore it if you did not request a reset.</p>`, { href: data.href, label: "Reset password" })
  })
};

const jobTemplates = {
  "application-received": (user, { job }) => ({
    subject: `Application received: ${job.title}`,
    html: shell("Application submitted", `<p>Hello ${escape(user.name)}, your application for <strong>${escape(job.title)}</strong> at ${escape(job.company?.name)} is now in the recruiter pipeline.</p>`)
  }),
  "recruiter-application": (user, { job, applicant }) => ({
    subject: `New applicant for ${job.title}`,
    html: shell("New candidate to review", `<p>${escape(applicant.name)} applied for <strong>${escape(job.title)}</strong>. Open the recruiter dashboard to review the pipeline.</p>`)
  })
};

export async function sendMail({ to, subject, html }) {
  const client = transport();
  if (!client) {
    logger.info(`Mail skipped in local mode: ${subject} -> ${to}`);
    return;
  }
  await client.sendMail({ from: env.MAIL_FROM, to, subject, html });
}

export async function sendAccountEmail(template, user, data = {}) {
  const message = accountTemplates[template]?.(user, data);
  if (message) await sendMail({ to: user.email, ...message });
}

export async function sendJobEmail(template, user, data = {}) {
  const message = user?.email && jobTemplates[template]?.(user, data);
  if (message) await sendMail({ to: user.email, ...message });
}
