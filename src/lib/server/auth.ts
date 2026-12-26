import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

const COOKIE = "avam_session";
export type Session = { role: "member" | "admin"; userId: number };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(session: Session, remember: boolean) {
  const token = randomBytes(32).toString("hex");
  const seconds = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 12;
  const sql = await db();
  await sql`DELETE FROM sessions WHERE expires_at < ${Date.now()}`;
  await sql`INSERT INTO sessions (token_hash, role, user_id, expires_at) VALUES (${hashToken(token)}, ${session.role}, ${session.userId}, ${Date.now() + seconds * 1000})`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Set AVAM_INSECURE_COOKIE=1 only to try a production build over plain http.
    secure: process.env.NODE_ENV === "production" && process.env.AVAM_INSECURE_COOKIE !== "1",
    path: "/",
    maxAge: remember ? seconds : undefined,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !process.env.DATABASE_URL) return null;
  const sql = await db();
  const [row] = await sql<{ role: Session["role"]; user_id: number }[]>`SELECT role, user_id FROM sessions WHERE token_hash = ${hashToken(token)} AND expires_at > ${Date.now()}`;
  return row ? { role: row.role, userId: row.user_id } : null;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token && process.env.DATABASE_URL) {
    const sql = await db();
    await sql`DELETE FROM sessions WHERE token_hash = ${hashToken(token)}`;
  }
  store.delete(COOKIE);
}

export async function requireAdmin() {
  const session = await getSession();
  if (session?.role !== "admin") redirect("/login");
  return session;
}
