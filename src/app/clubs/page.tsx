import type { Metadata } from "next";
import ClubsBoard from "@/components/ClubsBoard";
import { latestWinners } from "@/lib/server/draw";

export const metadata: Metadata = { title: "Clubs — AVAM Foundation" };

// picks up new lucky draw winners within a minute
export const revalidate = 60;

export default async function ClubsPage() {
  return <ClubsBoard winners={await latestWinners()} />;
}
