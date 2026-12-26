import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import Clubs from "@/components/Clubs";

export const metadata: Metadata = { title: "Clubs — AVAM Foundation" };

export default function ClubsPage() {
  return (
    <>
      <PageBanner title="Clubs" subtitle="Choose the club that suits you." />
      <Clubs />
    </>
  );
}
