import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import AuthForm from "@/components/AuthForm";
import { MEMBER_TITLES } from "@/lib/member-options";
import { feeText, PRICE_A, PRICE_B } from "@/lib/fees";

export const metadata: Metadata = { title: "Sign Up — AVAM Foundation" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? "");
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/membership");
  const fee = `${MEMBER_TITLES.gold} ${feeText(PRICE_A)}, ${MEMBER_TITLES.silver} ${feeText(PRICE_B)}, or join free as a ${MEMBER_TITLES.green}`;
  return <AuthForm mode="register" next={next} fee={fee} />;
}
