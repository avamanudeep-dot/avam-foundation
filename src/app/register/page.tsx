import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import AuthForm from "@/components/AuthForm";
import { feeText } from "@/lib/fees";
import { offer } from "@/lib/server/joining";

export const metadata: Metadata = { title: "Sign Up — AVAM Foundation" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? "");
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/membership");
  const current = process.env.DATABASE_URL ? (await offer()).fee : null;
  const fee = current === null ? "Join free" : `Contribute ${feeText(current)}, or join free`;
  return <AuthForm mode="register" next={next} fee={fee} />;
}
