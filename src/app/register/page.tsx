import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import AuthForm from "@/components/AuthForm";
import { feeText, phaseFor } from "@/lib/fees";
import { lastMemberNumber } from "@/lib/server/members";

export const metadata: Metadata = { title: "Sign Up — AVAM Foundation" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? "");
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/membership");
  const joined = process.env.DATABASE_URL ? await lastMemberNumber() : null;
  const fee = joined === null ? undefined : `${feeText(phaseFor(joined + 1).fee)}${phaseFor(joined + 1).fee ? " — you pay by UPI in the next step" : " membership"}`;
  return <AuthForm mode="register" next={next} fee={fee} />;
}
