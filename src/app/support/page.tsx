import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import SupportRow from "@/components/SupportRow";

export const metadata: Metadata = { title: "Support — AVAM Foundation" };

export default function SupportPage() {
  return (
    <>
      <PageBanner title="Support" subtitle="Help for families and children, donations and recognition." />
      <SupportRow />
    </>
  );
}
