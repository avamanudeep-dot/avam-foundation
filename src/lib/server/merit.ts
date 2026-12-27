import { cookies } from "next/headers";
import type { Kind } from "@/lib/merit";
import { getSession } from "./auth";
import { db } from "./db";

export type Application = {
  id: number; kind: Kind; ref: string; access_key: string; mobile: string; mobile2: string; details: Record<string, string>;
  status: string; stage: number; method: "" | "courier" | "venue" | "home"; delivery: Record<string, string>; volunteer_id: number | null; member_id: number | null; created_at: string;
};

export async function getApplication(ref: string): Promise<Application | undefined> {
  const sql = await db();
  const [row] = await sql<Application[]>`SELECT * FROM merit_applications WHERE ref = ${ref}`;
  return row;
}

export async function sscCount(): Promise<number | null> {
  if (!process.env.DATABASE_URL) return null;
  const sql = await db();
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM merit_applications WHERE kind = 'ssc'`;
  return n;
}

export async function rememberFamily(ref: string, key: string) {
  (await cookies()).set(`merit_${ref}`, key, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production" && process.env.AVAM_INSECURE_COOKIE !== "1",
  });
}

export async function accessToMerit(a: Application): Promise<"admin" | "volunteer" | "applicant" | null> {
  const session = await getSession();
  if (session?.role === "admin") return "admin";
  if ((await cookies()).get(`merit_${a.ref}`)?.value === a.access_key) return "applicant";
  if (session?.role === "member" && session.userId === a.member_id) return "applicant";
  if (session?.role === "member" && session.userId === a.volunteer_id) return "volunteer";
  return null;
}
