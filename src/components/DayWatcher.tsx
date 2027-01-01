"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { todayIST } from "@/lib/birthdays";

// A dashboard left open overnight reloads its data when the date changes in India.
export default function DayWatcher({ day }: { day: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => { if (todayIST() !== day) router.refresh(); }, 60000);
    return () => clearInterval(timer);
  }, [day, router]);
  return null;
}
