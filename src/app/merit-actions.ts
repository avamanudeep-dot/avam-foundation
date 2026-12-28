"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { validDob } from "@/lib/dob";
import { DELIVERY_FIELDS, KINDS, METHODS, SALARY_MIN, SSC_LIMIT, SSC_MIN_MARKS, STEPS, statusName } from "@/lib/merit";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { readDocument } from "@/lib/server/document";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { accessToMerit, getApplication, rememberFamily } from "@/lib/server/merit";
import { getMemberByMembershipId } from "@/lib/server/members";
import { getSettings, putSettings } from "@/lib/server/settings";

const text = (data: FormData, name: string, max = 120) => String(data.get(name) ?? "").trim().slice(0, max);
const MOBILE = /^[6-9]\d{9}$/;
const PIN = /^[1-9]\d{5}$/;
const now = () => new Date().toISOString();
const newKey = () => randomBytes(24).toString("hex");
const memberId = async () => { const session = await getSession(); return session?.role === "member" ? session.userId : null; };

const picked = async (data: FormData, name: string) => {
  const file = data.get(name);
  return file instanceof File && file.size > 0 ? await readDocument(file) : undefined;
};
const BAD_FILE = { message: "The file must be a JPG, PNG, WebP or PDF, up to 2 MB." };

function tellAdmin(subject: string, ref: string, rows: [string, string][]) {
  after(async () => sendEmail((await getSettings()).admin_email || process.env.ADMIN_EMAIL || "", `${subject} – ${ref}`,
    emailBody(subject, [["Application ID", ref], ...rows], [["Open", `${siteUrl()}/admin/merit/${ref}`, "#0b4a24"]])));
}

export async function applyFresher(_: FormState, data: FormData): Promise<FormState> {
  const details: Record<string, string> = {};
  for (const name of ["name", "dob", "email", "qualification", "company", "designation", "joiningDate", "salary", "address", "pin", "state"]) {
    details[name] = text(data, name, name === "address" ? 400 : 120);
    if (!details[name]) return { message: "Please fill every box." };
  }
  const mobile = text(data, "mobile", 10);
  if (!validDob(details.dob)) return { message: "Enter your date of birth." };
  if (!MOBILE.test(mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(details.email)) return { message: "Enter a valid email address." };
  if (!/^\d{4}-\d\d-\d\d$/.test(details.joiningDate) || details.joiningDate > now().slice(0, 10)) return { message: "Enter your joining date." };
  if (!/^\d{1,9}$/.test(details.salary) || Number(details.salary) < SALARY_MIN) return { message: "The monthly salary must be ₹1,00,000 or above." };
  if (!PIN.test(details.pin)) return { message: "Enter a 6 digit PIN code." };
  if (data.get("firstJob") !== "on") return { message: "Please confirm the first-job declaration." };
  const payslip = await picked(data, "payslip");
  if (payslip === undefined) return { message: "Upload your payslip." };
  if (!payslip) return BAD_FILE;

  const sql = await db();
  const [existing] = await sql`SELECT 1 FROM merit_applications WHERE kind = 'fresher' AND mobile = ${mobile}`;
  if (existing) return { message: "An application from this mobile number already exists. Please track it instead." };
  const key = newKey();
  const owner = await memberId();
  const ref = await sql.begin(async (tx) => {
    const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('fresher', 1) ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
    const ref = `AVAM-FA-${String(value).padStart(4, "0")}`;
    const [{ id }] = await tx`INSERT INTO merit_applications (kind, ref, access_key, mobile, details, status, stage, created_at, member_id)
      VALUES ('fresher', ${ref}, ${key}, ${mobile}, ${tx.json(details)}, 'submitted', 0, ${now()}, ${owner}) RETURNING id`;
    await tx`INSERT INTO merit_files ${tx({ ...payslip, application_id: id, purpose: "payslip", at: now() })}`;
    await tx`INSERT INTO merit_log (application_id, actor, action, public, at) VALUES (${id}, 'Applicant', 'Application submitted', true, ${now()})`;
    return ref;
  });
  await rememberFamily(ref, key);
  tellAdmin("New fresher achievement application", ref, [["Name", details.name], ["Company", details.company]]);
  after(() => sendEmail(details.email, `Application received – ${ref}`, emailBody("We received your application", [["Application ID", ref]], [["Track", `${siteUrl()}/merit/track`, "#0b4a24"]])));
  redirect(`/merit/application/${ref}?new=1`);
}

export async function registerSsc(_: FormState, data: FormData): Promise<FormState> {
  const details = { name: text(data, "name"), dob: text(data, "dob", 10), address: text(data, "address", 400), pin: text(data, "pin", 6), state: text(data, "state") };
  const mobile = text(data, "mobile", 10);
  const mobile2 = text(data, "mobile2", 10);
  if (Object.values(details).some((v) => !v)) return { message: "Please fill every box." };
  if (!validDob(details.dob) || details.dob < "2005-01-01" || details.dob > "2015-12-31") return { message: "Enter the student's date of birth." };
  if (!MOBILE.test(mobile) || !MOBILE.test(mobile2) || mobile === mobile2) return { message: "Enter two different 10 digit mobile numbers." };
  if (!PIN.test(details.pin)) return { message: "Enter a 6 digit PIN code." };
  if (data.get("consent") !== "on") return { message: "Parent or guardian consent is required." };

  const sql = await db();
  const key = newKey();
  const owner = await memberId();
  const result = await sql.begin(async (tx) => {
    // one registration at a time, so there can never be more than the limit
    await tx`SELECT pg_advisory_xact_lock(hashtext('ssc-2027'))`;
    const [{ n }] = await tx`SELECT count(*)::int AS n FROM merit_applications WHERE kind = 'ssc'`;
    if (n >= SSC_LIMIT) return { error: `Registrations are closed. All ${SSC_LIMIT} applications have been received.` };
    const [same] = await tx`SELECT 1 FROM merit_applications WHERE kind = 'ssc' AND lower(details->>'name') = ${details.name.toLowerCase()} AND details->>'dob' = ${details.dob}`;
    if (same) return { error: "This student is already registered. Please track the application instead." };
    const [family] = await tx`SELECT count(*)::int AS n FROM merit_applications WHERE kind = 'ssc' AND mobile = ${mobile}`;
    if (family.n >= 3) return { error: "This mobile number already has 3 registrations." };
    const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('ssc2027', 1) ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
    const ref = `AVAM-SSC-2027-${String(value).padStart(3, "0")}`;
    const [{ id }] = await tx`INSERT INTO merit_applications (kind, ref, access_key, mobile, mobile2, details, status, stage, created_at, member_id)
      VALUES ('ssc', ${ref}, ${key}, ${mobile}, ${mobile2}, ${tx.json(details)}, 'awaiting', 1, ${now()}, ${owner}) RETURNING id`;
    await tx`INSERT INTO merit_log (application_id, actor, action, public, at) VALUES (${id}, 'Parent / Guardian', 'Registration successful', true, ${now()})`;
    return { ref };
  });
  if ("error" in result) return { message: result.error! };
  await rememberFamily(result.ref, key);
  revalidatePath("/merit");
  tellAdmin("New SSC 2027 registration", result.ref, [["Student", details.name]]);
  redirect(`/merit/application/${result.ref}?new=1`);
}

export async function trackMerit(_: FormState, data: FormData): Promise<FormState> {
  const ref = text(data, "ref", 30).toUpperCase().replace(/\s/g, "");
  const mobile = text(data, "mobile", 10);
  // fresher applications have an empty mobile2, so an empty number must never reach the comparison below
  if (!MOBILE.test(mobile)) return { message: "Enter a valid 10 digit mobile number." };
  const sql = await db();
  const since = Date.now() - 15 * 60 * 1000;
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM help_attempts WHERE ref = ${ref} AND at > ${since}`;
  if (n >= 5) return { message: "Too many wrong tries. Please wait 15 minutes." };
  const found = await getApplication(ref);
  if (!found || (found.mobile !== mobile && found.mobile2 !== mobile)) {
    await sql`INSERT INTO help_attempts (ref, at) VALUES (${ref}, ${Date.now()})`;
    return { message: "No application matches that ID and mobile number." };
  }
  // proving the ID and mobile number while logged in adds it to the member's dashboard
  await sql`UPDATE merit_applications SET member_id = ${await memberId()} WHERE id = ${found.id} AND member_id IS NULL`;
  await rememberFamily(ref, found.access_key);
  redirect(`/merit/application/${ref}`);
}

export async function uploadMarksheet(_: FormState, data: FormData): Promise<FormState> {
  const a = await getApplication(text(data, "ref", 30));
  if (!a || a.kind !== "ssc" || (await accessToMerit(a)) !== "applicant") return { message: "Please track the application again." };
  if ((await getSettings()).ssc_marksheets !== "on") return { message: "Marksheet upload is not open yet. It opens after the SSC results are released." };
  if (!["awaiting", "more_docs", "not_eligible", "submitted"].includes(a.status)) return { message: "The marksheet is already being checked." };
  const extra = { school: text(data, "school"), board: text(data, "board"), hallTicket: text(data, "hallTicket", 30), marks: text(data, "marks", 3) };
  if (Object.values(extra).some((v) => !v)) return { message: "Please fill every box." };
  if (!/^\d{1,3}$/.test(extra.marks) || Number(extra.marks) > 600) return { message: "Enter the total marks out of 600." };
  const sheet = await picked(data, "marksheet");
  if (sheet === undefined) return { message: "Upload the official marksheet." };
  if (!sheet) return BAD_FILE;

  const sql = await db();
  const [used] = await sql`SELECT 1 FROM merit_applications WHERE kind = 'ssc' AND id <> ${a.id} AND upper(details->>'hallTicket') = ${extra.hallTicket.toUpperCase()}`;
  if (used) return { message: "This hall ticket number is already used by another application." };
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM merit_files WHERE application_id = ${a.id}`;
  if (n >= 10) return { message: "Too many uploads. Please contact AVAM Foundation." };
  // entered marks only decide whether a person checks it; nothing is approved automatically
  const eligible = Number(extra.marks) >= SSC_MIN_MARKS;
  await sql`UPDATE merit_applications SET details = details || ${sql.json(extra)}, status = ${eligible ? "submitted" : "not_eligible"}, stage = 2 WHERE id = ${a.id}`;
  await sql`INSERT INTO merit_files ${sql({ ...sheet, application_id: a.id, purpose: "marksheet", at: now() })}`;
  await sql`INSERT INTO merit_log (application_id, actor, action, public, at) VALUES (${a.id}, 'Parent / Guardian', ${`Marksheet submitted (${extra.marks}/600)`}, true, ${now()})`;
  if (eligible) tellAdmin("SSC marksheet to verify", a.ref, [["Student", a.details.name], ["Marks entered", `${extra.marks}/600`]]);
  revalidatePath(`/merit/application/${a.ref}`);
  return eligible ? { message: "Marksheet submitted for verification.", ok: true } : { message: `The award needs at least ${SSC_MIN_MARKS} out of 600.` };
}

export async function uploadExtra(_: FormState, data: FormData): Promise<FormState> {
  const a = await getApplication(text(data, "ref", 30));
  if (!a || (await accessToMerit(a)) !== "applicant" || a.status !== "more_docs") return { message: "Please track the application again." };
  const file = await picked(data, "document");
  if (file === undefined) return { message: "Choose a document." };
  if (!file) return BAD_FILE;
  const sql = await db();
  await sql`INSERT INTO merit_files ${sql({ ...file, application_id: a.id, purpose: "extra", at: now() })}`;
  await sql`UPDATE merit_applications SET status = ${a.kind === "ssc" ? "submitted" : "verification"} WHERE id = ${a.id}`;
  await sql`INSERT INTO merit_log (application_id, actor, action, public, at) VALUES (${a.id}, 'Applicant', 'Additional document uploaded', true, ${now()})`;
  tellAdmin("Additional document received", a.ref, []);
  revalidatePath(`/merit/application/${a.ref}`);
  return { message: "Uploaded.", ok: true };
}

// all admin changes to an application are recorded
export async function updateMerit(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const a = await getApplication(text(data, "ref", 30));
  if (!a) return { message: "Application not found." };
  const sql = await db();
  const what = text(data, "what", 20);
  const note = text(data, "note", 800);
  const log = (action: string, isPublic: boolean) => sql`INSERT INTO merit_log (application_id, actor, action, public, at) VALUES (${a.id}, ${`Admin ${admin.userId}`}, ${action}, ${isPublic}, ${now()})`;
  const verifiedStage = STEPS[a.kind].findIndex(([key]) => key === "verified");
  const notify = (heading: string) => after(() => sendEmail(a.details.email ?? "", `${heading} – ${a.ref}`, emailBody(heading, [["Application ID", a.ref], ...(note ? [["Message", note] as [string, string]] : [])])));

  if (what === "status") {
    const status = text(data, "status", 20);
    const step = STEPS[a.kind].findIndex(([key]) => key === status);
    if (step < 0 && status !== "more_docs" && status !== "not_eligible") return { message: "Choose a status." };
    if (step < 0 && !note) return { message: "Write a message for the applicant." };
    if (status === "verified") {
      if (data.get("checked") !== "on") return { message: "Tick the box to confirm you checked the documents." };
      const [{ n }] = await sql`SELECT count(*)::int AS n FROM merit_files WHERE application_id = ${a.id} AND purpose = ${a.kind === "ssc" ? "marksheet" : "payslip"}`;
      if (!n) return { message: "No document has been uploaded to verify." };
      if (a.kind === "ssc" && Number(a.details.marks) < SSC_MIN_MARKS) return { message: `The marks are below ${SSC_MIN_MARKS}.` };
    }
    if (step > verifiedStage && a.stage < verifiedStage) return { message: "Verify the achievement first." };
    await sql`UPDATE merit_applications SET status = ${status}, stage = ${step >= 0 ? step : a.stage} WHERE id = ${a.id}`;
    await log(`${statusName(a.kind, status)}${note ? `: ${note}` : ""}`, true);
    notify(statusName(a.kind, status));
  } else if (what === "appreciation") {
    const method = text(data, "method", 10) as keyof typeof METHODS;
    if (!(method in METHODS)) return { message: "Choose how to appreciate." };
    if (a.stage < verifiedStage || a.status === "not_eligible") return { message: "Verify the achievement first." };
    const delivery = Object.fromEntries(DELIVERY_FIELDS[method].map(([key]) => [key, text(data, `${method}_${key}`, 300)]));
    if (method === "courier" ? !delivery.courier : !delivery.date) return { message: method === "courier" ? "Enter the courier name." : "Enter the date." };
    if (method === "venue" && !delivery.venue) return { message: "Enter the venue address." };
    const completed = data.get("completed") === "on";
    const status = completed ? "completed" : "scheduled";
    await sql`UPDATE merit_applications SET method = ${method}, delivery = ${sql.json(delivery)}, status = ${status}, stage = ${STEPS[a.kind].findIndex(([key]) => key === status)} WHERE id = ${a.id}`;
    await log(`${statusName(a.kind, status)}: ${METHODS[method]}`, true);
    notify(statusName(a.kind, status));
  } else if (what === "volunteer") {
    const id = text(data, "membershipId", 20);
    const volunteer = id ? await getMemberByMembershipId(id) : undefined;
    if (id && !volunteer) return { message: "No member has that membership ID." };
    await sql`UPDATE merit_applications SET volunteer_id = ${volunteer?.id ?? null} WHERE id = ${a.id}`;
    await log(`Volunteer: ${volunteer ? `${volunteer.membership_id} ${volunteer.name}` : "none"}`, false);
  } else if (what === "note") {
    if (!note) return { message: "Write the note." };
    await log(`Note: ${note}`, false);
  } else return { message: "Unknown action." };

  revalidatePath(`/admin/merit/${a.ref}`);
  return { message: "Saved.", ok: true };
}

export async function setMarksheetUploads(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const on = data.get("open") === "on" ? "on" : "off";
  await putSettings({ ssc_marksheets: on });
  const sql = await db();
  await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, 'SSC marksheet upload', ${on}, ${now()})`;
  revalidatePath("/admin/merit");
  return { message: on === "on" ? `Marksheet upload is open for ${KINDS.ssc}.` : "Marksheet upload is closed.", ok: true };
}
