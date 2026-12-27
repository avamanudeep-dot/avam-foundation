import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign Up — AVAM Foundation" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? "");
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/membership");
  return <AuthForm mode="register" next={next} />;
}
