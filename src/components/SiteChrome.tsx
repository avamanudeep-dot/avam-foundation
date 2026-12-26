"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// The login and sign up screens are full page, without the header and footer.
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname === "/login" || pathname === "/register" ? null : children;
}
