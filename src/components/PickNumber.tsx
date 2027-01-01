import Link from "next/link";
import NumberPicker from "@/components/NumberPicker";
import { band, feeText } from "@/lib/fees";
import { cardForFee, MEMBER_TITLES } from "@/lib/member-options";
import { db } from "@/lib/server/db";
import { takenNumbers } from "@/lib/server/joining";
import type { Member } from "@/lib/server/members";

// Only the numbers leave the server, never who holds them.
export default async function PickNumber({ member, fee }: { member: Member; fee: number }) {
  const [from, to] = band(fee)!;
  const taken = (await (await db()).begin((tx) => takenNumbers(tx, member.id))).filter((n) => n >= from && n <= to);
  // numbers from their date of birth: the day, day and month, month and day
  const [, month, day] = member.dob.split("-").map(Number);
  const birthday = day ? [month * 100 + day, day * 100 + month, day] : [];
  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8 text-center">
      <h1 className="font-display text-2xl font-bold text-[#06331f]">Choose your Membership ID</h1>
      <p className="text-sm text-slate-600">{MEMBER_TITLES[cardForFee(fee)]} · {feeText(fee)} · numbers {from} to {to}</p>
      <NumberPicker key={fee} fee={fee} from={from} to={to} taken={taken} birthday={birthday} />
      <Link href="/membership" className="inline-block text-sm font-semibold text-brand-green underline">Back</Link>
    </section>
  );
}
