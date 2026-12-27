import Hero from "@/components/Hero";
import Mission from "@/components/Mission";
import Membership from "@/components/Membership";
import Clubs from "@/components/Clubs";
import SupportRow from "@/components/SupportRow";
import Contest from "@/components/Contest";
import Gallery from "@/components/Gallery";
import { availableSlots } from "@/lib/server/donations";

// picks up gallery changes within a minute
export const revalidate = 60;

export default async function Home() {
  const slots = await availableSlots();
  return (
    <>
      <Hero />
      <Mission />
      <Membership />
      <Clubs slots={slots} />
      <SupportRow />
      <Contest />
      <Gallery />
    </>
  );
}
