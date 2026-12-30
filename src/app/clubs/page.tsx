import type { Metadata } from "next";
import ClubsBoard from "@/components/ClubsBoard";
import { availableSlots } from "@/lib/server/donations";
import { latestWinners } from "@/lib/server/draw";

export const metadata: Metadata = { title: "Clubs — AVAM Foundation", description: "AVAM Foundation clubs: join a club, contribute every month and take part in social service." };

// picks up new lucky draw winners within a minute
export const revalidate = 60;

export default async function ClubsPage() {
  const [winners, slots] = await Promise.all([latestWinners(), availableSlots()]);
  return <ClubsBoard winners={winners} slots={slots} />;
}
