"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { APPROVED, CATEGORIES, OWNERSHIP, SITUATIONS, STATUSES, STEPS, rupees, type FamilyMember, type Status } from "@/lib/help";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { accessTo, addLog, getRequest, publicCases, rememberApplicant } from "@/lib/server/help";
import { getMember, getMemberByMembershipId } from "@/lib/server/members";
import { getSettings, paymentsReady } from "@/lib/server/settings";
import { utrTaken } from "@/lib/server/utr";

const text = (data: FormData, name: string, max = 120) => String(data.get(name) ?? "").trim().slice(0, max);
const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const whole = (value: string, min: number, max: number) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
const now = () => new Date().toISOString();
const adminEmail = async () => (await getSettings()).admin_email || process.env.ADMIN_EMAIL || "";

// JPG, PNG, WebP or PDF, recognised by the first bytes
async function readDocument(file: File) {
  if (file.size > 2 * 1024 * 1024) return null;
  const data = new Uint8Array(await file.arrayBuffer());
  const hex = Buffer.from(data.slice(0, 12)).toString("hex");
  const type = hex.startsWith("ffd8ff") ? "image/jpeg" : hex.startsWith("89504e470d0a1a0a") ? "image/png"
    : hex.startsWith("52494646") && hex.endsWith("57454250") ? "image/webp" : hex.startsWith("255044462d") ? "application/pdf" : null;
  return type && { name: file.name.slice(-80), data, data_type: type };
}

async function readDocuments(data: FormData) {
  const files = data.getAll("documents").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 5) return { error: "Add at most 5 documents." };
  if (files.reduce((n, f) => n + f.size, 0) > 2.5 * 1024 * 1024) return { error: "The documents are too large together (2.5 MB). Add fewer now; you can upload more from the tracking page." };
  const docs = [];
  for (const file of files) {
    const doc = await readDocument(file);
    if (!doc) return { error: "Documents must be JPG, PNG, WebP or PDF, up to 2 MB each." };
    docs.push(doc);
  }
  return { docs };
}

export async function applyForHelp(_: FormState, data: FormData): Promise<FormState> {
  const t = (name: string, max?: number) => text(data, name, max);
  for (const [name, label] of [["firstName", "First name"], ["surname", "Surname"], ["mandal", "Mandal"], ["district", "District"], ["state", "State"], ["address", "Address"], ["houseType", "House type"], ["problem", "Explanation of the problem"]]) {
    if (!t(name)) return { message: `${label} is required.` };
  }
  const mobile = t("mobile");
  const email = t("email").toLowerCase();
  const amount = t("amount");
  const signature = String(data.get("signature") ?? "");
  if (!MOBILE.test(mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (email && !EMAIL.test(email)) return { message: "Enter a valid email address, or leave it empty." };
  if (!whole(t("age"), 18, 110)) return { message: "The applicant's age must be 18 to 110." };
  if (!/^[1-9]\d{5}$/.test(t("pin"))) return { message: "Enter a 6 digit PIN code." };
  if (!SITUATIONS.includes(t("situation"))) return { message: "Choose your family situation." };
  if (!whole(t("familyCount"), 1, 30)) return { message: "Enter the number of family members." };
  if (!whole(t("income"), 0, 10_000_000)) return { message: "Enter the monthly family income in rupees." };
  if (!OWNERSHIP.includes(t("ownership"))) return { message: "Choose own or rented house." };
  if (!CATEGORIES.includes(t("category"))) return { message: "Choose the kind of support." };
  if (!whole(amount, 1, 10_000_000)) return { message: "Enter the amount needed in rupees." };
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signature) || signature.length > 200_000) return { message: "Please sign in the signature box." };
  if (data.get("genuine") !== "on" || data.get("enquiry") !== "on") return { message: "Please accept the declaration and the verification consent." };

  const names = data.getAll("memberName").map(String);
  const family: FamilyMember[] = names.slice(0, 20).map((name, i) => ({ name: name.trim().slice(0, 80), age: String(data.getAll("memberAge")[i] ?? "").slice(0, 3), relation: String(data.getAll("memberRelation")[i] ?? "").slice(0, 40) })).filter((m) => m.name);
  const picked = await readDocuments(data);
  if ("error" in picked) return { message: picked.error! };

  // membership details are attached only for the member who is logged in
  const session = await getSession();
  const member = session?.role === "member" ? await getMember(session.userId) : undefined;
  const details = {
    firstName: t("firstName"), surname: t("surname"), gothram: t("gothram"), age: t("age"), mandal: t("mandal"), district: t("district"), state: t("state"), pin: t("pin"),
    address: t("address", 400), situation: t("situation"), familyCount: t("familyCount"), income: t("income"), ownership: t("ownership"), houseType: t("houseType"),
    family, problem: t("problem", 4000), publicConsent: data.get("publicConsent") === "on", membershipId: member?.membership_id ?? "",
  };

  const sql = await db();
  const [recent] = await sql`SELECT count(*)::int AS n FROM help_requests WHERE mobile = ${mobile} AND created_at > ${new Date(Date.now() - 86_400_000).toISOString()}`;
  if (recent.n >= 3) return { message: "Requests from this mobile number were already sent today. Please track them instead." };

  const key = randomBytes(24).toString("hex");
  const ref = await sql.begin(async (tx) => {
    // the counter row makes simultaneous applications wait their turn
    const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('help', 1) ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
    const ref = `AVAM-HH-${String(value).padStart(4, "0")}`;
    await tx`INSERT INTO help_requests (id, ref, access_key, member_id, details, mobile, email, category, amount_needed, signature, created_at)
      VALUES (${value}, ${ref}, ${key}, ${member?.id ?? null}, ${tx.json(details)}, ${mobile}, ${email}, ${t("category")}, ${Number(amount)}, ${signature}, ${now()})`;
    for (const doc of picked.docs) await tx`INSERT INTO help_files ${tx({ ...doc, request_id: value, at: now() })}`;
    await tx`INSERT INTO help_log (request_id, actor, action, public, at) VALUES (${value}, 'Applicant', ${STATUSES.submitted}, true, ${now()})`;
    return ref;
  });
  await rememberApplicant(ref, key);
  after(async () => {
    await sendEmail(await adminEmail(), `New Helping Hands request – ${ref}`, emailBody("New support request", [["Request ID", ref], ["Category", t("category")], ["Amount needed", rupees(Number(amount))], ["District", details.district]],
      [["Review request", `${siteUrl()}/admin/helping-hands/${ref}`, "#0b4a24"]]));
    await sendEmail(email, `We received your request – ${ref}`, emailBody("Your request is submitted", [["Request ID", ref], ["Please note", "Assistance depends on verification, approval and available funds."]],
      [["Track your request", `${siteUrl()}/helping-hands/track`, "#0b4a24"]]));
  });
  redirect(`/helping-hands/request/${ref}?new=1`);
}

export async function trackRequest(_: FormState, data: FormData): Promise<FormState> {
  const ref = text(data, "ref", 20).toUpperCase().replace(/\s/g, "");
  const mobile = text(data, "mobile", 10);
  const sql = await db();
  const since = Date.now() - 15 * 60 * 1000;
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM help_attempts WHERE ref = ${ref} AND at > ${since}`;
  if (n >= 5) return { message: "Too many wrong tries. Please wait 15 minutes." };
  const request = /^AVAM-HH-\d{4,}$/.test(ref) ? await getRequest(ref) : undefined;
  if (!request || request.mobile !== mobile) {
    await sql`DELETE FROM help_attempts WHERE at < ${since}`;
    await sql`INSERT INTO help_attempts (ref, at) VALUES (${ref}, ${Date.now()})`;
    return { message: "No request matches that Request ID and mobile number." };
  }
  await rememberApplicant(ref, request.access_key);
  redirect(`/helping-hands/request/${ref}`);
}

export async function addDocument(_: FormState, data: FormData): Promise<FormState> {
  const request = await getRequest(text(data, "ref", 20));
  if (!request || (await accessTo(request)) !== "applicant") return { message: "Please track your request again." };
  const picked = await readDocuments(data);
  if ("error" in picked) return { message: picked.error! };
  if (!picked.docs.length) return { message: "Choose a document first." };
  const sql = await db();
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM help_files WHERE request_id = ${request.id}`;
  if (n + picked.docs.length > 15) return { message: "This request already has the most documents allowed." };
  for (const doc of picked.docs) await sql`INSERT INTO help_files ${sql({ ...doc, request_id: request.id, at: now() })}`;
  await addLog(request.id, "Applicant", `Uploaded ${picked.docs.length} document(s)`, true);
  revalidatePath(`/helping-hands/request/${request.ref}`);
  return { message: "Uploaded.", ok: true };
}

// Every admin change on a case goes through here, so each one is recorded.
export async function updateCase(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const request = await getRequest(text(data, "ref", 20));
  if (!request) return { message: "Request not found." };
  const sql = await db();
  const what = text(data, "what", 20);
  const note = text(data, "note", 1000);

  if (what === "status") {
    const status = text(data, "status", 20) as Status;
    if (!(status in STATUSES)) return { message: "Choose a status." };
    if ((status === "rejected" || status === "more_info") && !note) return { message: "Write a message for the applicant." };
    const step = STEPS.indexOf(status);
    await sql`UPDATE help_requests SET status = ${status}, stage = ${step >= 0 ? step : request.stage},
      published = ${APPROVED.includes(status) && status !== "delivered" ? request.published : false} WHERE id = ${request.id}`;
    await addLog(request.id, "Admin", note ? `${STATUSES[status]}: ${note}` : STATUSES[status], true);
    if (["approved", "rejected", "more_info", "assigned", "delivered"].includes(status)) {
      after(() => sendEmail(request.email, `${STATUSES[status]} – ${request.ref}`, emailBody(STATUSES[status], [["Request ID", request.ref], ...(note ? [["Message", note] as [string, string]] : [])],
        [["Track your request", `${siteUrl()}/helping-hands/track`, "#0b4a24"]])));
    }
  } else if (what === "volunteer") {
    const id = text(data, "membershipId", 20);
    const volunteer = id ? await getMemberByMembershipId(id) : undefined;
    if (id && !volunteer) return { message: "No member has that membership ID." };
    await sql`UPDATE help_requests SET volunteer_id = ${volunteer?.id ?? null}, enquiry_date = ${text(data, "enquiry_date", 10)} WHERE id = ${request.id}`;
    await addLog(request.id, "Admin", `Volunteer: ${volunteer ? `${volunteer.membership_id} ${volunteer.name}` : "none"} · Home enquiry: ${text(data, "enquiry_date", 10) || "not scheduled"}`);
  } else if (what === "note") {
    if (!note) return { message: "Write the note." };
    await addLog(request.id, "Admin", `Note: ${note}`);
  } else if (what === "donor") {
    await sql`UPDATE help_requests SET assigned_donor = ${note} WHERE id = ${request.id}`;
    await addLog(request.id, "Admin", `Assigned donor: ${note || "none"}`);
  } else if (what === "delivered") {
    const amount = text(data, "amount", 10);
    if (!whole(amount, 1, 10_000_000) || !note) return { message: "Enter the amount given and what was delivered." };
    if (!APPROVED.includes(request.status)) return { message: "Approve the request first." };
    await sql`UPDATE help_requests SET delivered_amount = delivered_amount + ${Number(amount)}, status = 'delivered', stage = 7, published = false WHERE id = ${request.id}`;
    await addLog(request.id, "Admin", `Support delivered: ${rupees(Number(amount))} — ${note}`, true);
    after(() => sendEmail(request.email, `Support delivered – ${request.ref}`, emailBody("Support delivered", [["Request ID", request.ref], ["Amount", rupees(Number(amount))]])));
  } else if (what === "publish") {
    const publish = data.get("publish") === "on";
    const summary = text(data, "summary", 600);
    if (publish) {
      if (!request.details.publicConsent) return { message: "The applicant did not agree to a public listing." };
      if (!["approved", "searching", "assigned", "supporting"].includes(request.status)) return { message: "Only approved cases can be published." };
      if (summary.length < 20) return { message: "Write a short description without names, phone numbers or addresses." };
      const private_ = [request.details.firstName, request.details.surname, request.mobile, ...request.details.family.map((m) => m.name)].flatMap((v) => v.split(/\s+/)).filter((v) => v.length > 2);
      if (private_.some((v) => summary.toLowerCase().includes(v.toLowerCase())) || /\d{10}/.test(summary)) return { message: "The description contains a name or phone number. Remove it." };
    }
    await sql`UPDATE help_requests SET published = ${publish}, public_summary = ${summary} WHERE id = ${request.id}`;
    await addLog(request.id, "Admin", publish ? "Published on the website" : "Removed from the website");
  } else return { message: "Unknown action." };

  revalidatePath(`/admin/helping-hands/${request.ref}`);
  revalidatePath("/helping-hands");
  return { message: "Saved.", ok: true };
}

export async function volunteerNote(_: FormState, data: FormData): Promise<FormState> {
  const request = await getRequest(text(data, "ref", 20));
  if (!request || (await accessTo(request)) !== "volunteer") return { message: "This case is not assigned to you." };
  const note = text(data, "note", 2000);
  if (!note) return { message: "Write your visit report." };
  await addLog(request.id, "Volunteer", note);
  revalidatePath("/volunteer");
  return { message: "Report saved.", ok: true };
}

export async function donateToCase(_: FormState, data: FormData): Promise<FormState> {
  const caseRef = text(data, "case", 20);
  const [open] = await publicCases(caseRef);
  if (!open) return { message: "This case is not open for donations." };
  const name = text(data, "name", 100);
  const mobile = text(data, "mobile", 10);
  const email = text(data, "email").toLowerCase();
  const amount = text(data, "amount", 10);
  const utr = text(data, "utr", 40).replace(/\s/g, "").toUpperCase();
  const left = open.amount_needed - open.raised;
  if (name.length < 2) return { message: "Enter your name." };
  if (!MOBILE.test(mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (email && !EMAIL.test(email)) return { message: "Enter a valid email address, or leave it empty." };
  if (left <= 0) return { message: "This case is already fully funded. Thank you!" };
  if (!whole(amount, 10, left)) return { message: `Enter an amount from ₹10 to ${rupees(left)}.` };
  if (!/^[A-Z0-9]{10,25}$/.test(utr)) return { message: "Enter the UTR / transaction number from your receipt." };
  if (!paymentsReady(await getSettings())) return { message: "Online donations are not open yet." };

  const session = await getSession();
  const request = (await getRequest(caseRef))!;
  const ref = `HD-${randomBytes(8).toString("hex").toUpperCase()}`;
  const sql = await db();
  try {
    const taken = await sql.begin(async (tx) => {
      if (await utrTaken(tx, utr)) return true;
      await tx`INSERT INTO help_donations (ref, request_id, member_id, name, mobile, email, amount, utr, created_at)
        VALUES (${ref}, ${request.id}, ${session?.role === "member" ? session.userId : null}, ${name}, ${mobile}, ${email}, ${Number(amount)}, ${utr}, ${now()})`;
      return false;
    });
    if (taken) return { message: "This UTR number was already submitted." };
  } catch (error) {
    if (isDuplicate(error)) return { message: "This UTR number was already submitted." };
    throw error;
  }
  after(async () => sendEmail(await adminEmail(), `New Helping Hands donation – ${caseRef}`, emailBody("Donation to verify", [["Request ID", caseRef], ["Donor", name], ["Mobile", mobile], ["Amount", rupees(Number(amount))], ["UTR number", utr]],
    [["Verify payment", `${siteUrl()}/admin/helping-hands/${caseRef}`, "#0b4a24"]])));
  redirect(`/helping-hands/donation/${ref}`);
}

export async function verifyHelpDonation(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const ref = text(data, "ref", 40);
  const approve = data.get("decision") === "approve";
  const reason = text(data, "reason", 300);
  const amount = text(data, "amount", 10);
  if (approve && (data.get("checked") !== "on" || !whole(amount, 1, 10_000_000))) return { message: "Enter the amount seen in the bank and tick the box." };
  if (!approve && !reason) return { message: "Write the reason for rejecting." };
  const sql = await db();
  const done = await sql.begin(async (tx) => {
    const [row] = await tx`SELECT d.*, r.ref AS case_ref FROM help_donations d JOIN help_requests r ON r.id = d.request_id WHERE d.ref = ${ref} FOR UPDATE OF d`;
    if (!row || row.status !== "pending") return null;
    let receipt: string | null = null;
    if (approve) {
      const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('help_receipt', 1) ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
      receipt = `AVAM-HHR${String(value).padStart(5, "0")}`;
    }
    await tx`UPDATE help_donations SET status = ${approve ? "approved" : "rejected"}, amount = ${approve ? Number(amount) : row.amount}, receipt_no = ${receipt},
      reject_reason = ${approve ? null : reason}, decided_at = ${now()}, decided_by = ${admin.userId} WHERE ref = ${ref}`;
    await tx`INSERT INTO help_log (request_id, actor, action, at) VALUES (${row.request_id}, 'Admin',
      ${approve ? `Confirmed donation ${rupees(Number(amount))} (${receipt}, UTR ${row.utr})` : `Rejected donation UTR ${row.utr}: ${reason}`}, ${now()})`;
    return row;
  });
  if (!done) return { message: "This payment is not waiting for verification." };
  after(() => sendEmail(done.email, approve ? "Thank you – your donation is confirmed" : "We could not verify your donation", emailBody(approve ? "Donation confirmed" : "Donation not verified",
    [["Request ID", done.case_ref], ["Amount", rupees(approve ? Number(amount) : done.amount)], ["UTR number", done.utr], ...(approve ? [] : [["Reason", reason] as [string, string]])],
    [["View", `${siteUrl()}/helping-hands/donation/${ref}`, "#0b4a24"]])));
  revalidatePath(`/admin/helping-hands/${done.case_ref}`);
  revalidatePath("/helping-hands");
  return { message: approve ? "Donation confirmed." : "Donation rejected.", ok: true };
}
