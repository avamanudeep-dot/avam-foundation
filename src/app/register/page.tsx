import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import AuthForm from "@/components/AuthForm";
import { feeText, PRICE_A, PRICE_B } from "@/lib/fees";

export const metadata: Metadata = { title: "Sign Up — AVAM Foundation" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? "");
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/membership");
  const fee = `Contribute ${feeText(PRICE_A)} or ${feeText(PRICE_B)}, or join free`;
  return <AuthForm mode="register" next={next} fee={fee} />;
}
