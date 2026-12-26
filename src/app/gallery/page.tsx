import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import Gallery from "@/components/Gallery";

export const metadata: Metadata = { title: "Gallery — AVAM Foundation" };

export default function GalleryPage() {
  return (
    <>
      <PageBanner title="Gallery" subtitle="Moments from our work." />
      <Gallery />
    </>
  );
}
