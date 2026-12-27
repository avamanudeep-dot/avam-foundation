import type { Metadata } from "next";
import MeritLookup from "@/components/MeritLookup";

export const metadata: Metadata = { title: "Upload Marksheet — AVAM Foundation" };
export default function Page() {
  return <MeritLookup title="Upload Marksheet" intro="After the SSC results, find your registration with its ID and the parent or guardian's mobile number." />;
}
