import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import AuthForm from "@/components/AuthForm";
import { ADMIN_SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Login — AVAM Foundation" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? "");
  const session = await getSession();
  if (session?.role === "admin") redirect(ADMIN_SITE ? "/admin/media" : "/admin");
  if (session && !ADMIN_SITE) redirect("/membership");
  return <AuthForm mode="login" adminOnly={ADMIN_SITE} next={next} />;
}
