import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import Gallery from "@/components/Gallery";

export const metadata: Metadata = { title: "Gallery — AVAM Foundation", description: "Photos and videos from AVAM Foundation's social service activities." };

// picks up gallery changes within a minute
export const revalidate = 60;

export default function GalleryPage() {
  return (
    <>
      <PageBanner title="Gallery" subtitle="Moments from our work." />
      <Gallery all />
    </>
  );
}
