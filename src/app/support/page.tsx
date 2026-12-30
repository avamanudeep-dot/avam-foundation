import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import SupportRow from "@/components/SupportRow";

export const metadata: Metadata = { title: "Support — AVAM Foundation", description: "Support AVAM Foundation and help students, families and individuals in need." };

export default function SupportPage() {
  return (
    <>
      <PageBanner title="Support" subtitle="Help for families and children, donations and recognition." />
      <SupportRow />
    </>
  );
}
