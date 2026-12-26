import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import Mission from "@/components/Mission";
import Gallery from "@/components/Gallery";
import Contest from "@/components/Contest";

export const metadata: Metadata = { title: "Our Work — AVAM Foundation" };

// picks up gallery changes within a minute
export const revalidate = 60;

export default function OurWorkPage() {
  return (
    <>
      <PageBanner title="Our Work" subtitle="What we do in the community." />
      <Mission />
      <Gallery />
      <Contest />
    </>
  );
}
