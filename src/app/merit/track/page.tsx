import type { Metadata } from "next";
import MeritLookup from "@/components/MeritLookup";

export const metadata: Metadata = { title: "Track Application — AVAM Foundation" };
export default function Page() {
  return <MeritLookup title="Track Application" intro="Enter your ID and the mobile number you registered with." />;
}
