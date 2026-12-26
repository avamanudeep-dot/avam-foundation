import type { Metadata } from "next";
import Image from "next/image";
import PageBanner from "@/components/PageBanner";
import Mission from "@/components/Mission";

export const metadata: Metadata = { title: "About Us — AVAM Foundation" };

export default function AboutPage() {
  return (
    <>
      <PageBanner title="About Us" subtitle="AVAM Foundation is a community-driven initiative to support education, families, and individuals in need." />
      <Image src="/images/logo-full.png" alt="AVAM Foundation — Together for a Better Tomorrow" width={320} height={320} className="mx-auto mt-8 h-auto w-64 sm:w-80" />
      <Mission />
    </>
  );
}
