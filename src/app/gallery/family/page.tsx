import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import Gallery from "@/components/Gallery";
import { FAMILY } from "@/lib/folders";

export const metadata: Metadata = { title: "AVAM Family Photos — AVAM Foundation" };

// picks up gallery changes within a minute
export const revalidate = 60;

export default function FamilyPhotosPage() {
  return (
    <>
      <PageBanner title={FAMILY} subtitle="Our AVAM family." />
      <Gallery all folder={FAMILY} />
    </>
  );
}
