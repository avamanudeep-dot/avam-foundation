import type { Metadata } from "next";
import ClubsBoard from "@/components/ClubsBoard";

export const metadata: Metadata = { title: "Clubs — AVAM Foundation" };

export default function ClubsPage() {
  return <ClubsBoard />;
}
