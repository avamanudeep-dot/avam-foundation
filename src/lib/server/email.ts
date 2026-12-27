import nodemailer from "nodemailer";
import { db } from "./db";

// Sends through Gmail (GMAIL_USER + GMAIL_APP_PASSWORD) or Resend (RESEND_API_KEY + EMAIL_FROM).
// If neither is set nothing is sent, and the reason is recorded.
export async function sendEmail(to: string, subject: string, html: string, attachment?: { filename: string; content: Uint8Array }) {
  if (!to) return;
  const gmail = process.env.GMAIL_USER;
  // Google shows app passwords in groups of four; the spaces are not part of it
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const file = attachment && { filename: attachment.filename, content: Buffer.from(attachment.content) };
  let error: string | null = null;
  try {
    if (gmail && appPassword) {
      const mail = nodemailer.createTransport({ service: "gmail", auth: { user: gmail, pass: appPassword }, connectionTimeout: 10_000, socketTimeout: 10_000 });
      await mail.sendMail({ from: `AVAM Foundation <${gmail}>`, to, subject, html, attachments: file ? [file] : [] });
    } else if (!key || !from) error = "Email is not set up (GMAIL_USER / GMAIL_APP_PASSWORD).";
    else {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, subject, html, attachments: file && [{ filename: file.filename, content: file.content.toString("base64") }] }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) error = `Email service answered ${response.status}`;
    }
  } catch (e) {
    error = (e as Error).message;
  }
  const sql = await db();
  await sql`INSERT INTO notifications (to_email, subject, sent, error, at) VALUES (${to}, ${subject}, ${!error}, ${error}, ${new Date().toISOString()})`;
}

export const siteUrl = () => (process.env.SITE_URL || "https://www.avamfoundation.org").replace(/\/$/, "");

const escape = (v: unknown) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function emailBody(heading: string, rows: [string, unknown][], buttons: [string, string, string][] = []) {
  return `<div style="font-family:Arial,sans-serif;color:#10251a"><h2 style="color:#0b4a24">${escape(heading)}</h2><table cellpadding="6">${rows
    .map(([k, v]) => `<tr><td style="color:#667">${escape(k)}</td><td><b>${escape(v)}</b></td></tr>`).join("")}</table><p>${buttons
    .map(([label, href, colour]) => `<a href="${escape(href)}" style="display:inline-block;margin-right:10px;padding:12px 20px;border-radius:8px;color:#fff;text-decoration:none;background:${colour}">${escape(label)}</a>`).join("")}</p></div>`;
}
