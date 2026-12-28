"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, User, X } from "lucide-react";
import { NAV_LINKS } from "@/lib/navigation";
import { logout } from "@/app/actions";

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [user, setUser] = useState<{ role: "member" | "admin"; label: string } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const home = user?.role === "admin" ? "/admin" : "/membership";

  useEffect(() => {
    fetch("/api/me", { cache: "no-store" }).then((r) => r.json()).then((d) => setUser(d.user)).catch(() => setUser(null));
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleLogout() {
    window.dispatchEvent(new Event("avam:logout"));
    setUser(null);
    setOpen(false);
    await logout();
  }

  return (
    <header className={`sticky top-0 z-50 border-b border-black/5 bg-white/90 backdrop-blur transition-shadow duration-200 ${scrolled ? "shadow-md" : ""}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/images/logo.png" alt="AVAM Foundation logo" width={44} height={44} />
          <span className="leading-tight">
            <span className="block font-display text-base font-bold tracking-wide text-brand-green min-[380px]:text-lg sm:text-xl">
              AVAM FOUNDATION
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-neutral-500 sm:text-xs">
              Together for a Better Tomorrow
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-brand-green">
              <Laurel />
              <span className="text-lg font-extrabold leading-none sm:text-2xl">600+</span>
              <span className="text-[10px] font-bold leading-[1.15] sm:text-xs">
                Social Services<br />Successfully Served
              </span>
              <Laurel flip />
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 whitespace-nowrap xl:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={`text-sm font-medium transition-colors hover:text-brand-green ${pathname === link.href ? "text-brand-green" : "text-neutral-700"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden whitespace-nowrap xl:block">
          {user ? (
            <div className="flex items-center gap-3">
              <Link href={home} className="flex max-w-40 items-center gap-1.5 text-sm font-semibold text-brand-green hover:underline"><User size={16} className="shrink-0" /><span className="truncate">{user.label}</span></Link>
              <button type="button" onClick={handleLogout} className="rounded-full border border-brand-green px-4 py-2 text-sm font-semibold text-brand-green">Logout</button>
            </div>
          ) : (
          <Link href="/login" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-full bg-brand-green px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-green-light">
            <User size={16} />
            Login / Register
          </Link>
          )}
        </div>

        <button
          className="rounded-md p-2 text-neutral-700 xl:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-black/5 bg-white px-4 py-4 xl:hidden">
          <nav className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="text-sm font-medium text-neutral-700 hover:text-brand-green"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link href={home} onClick={() => setOpen(false)} className="text-sm font-semibold text-brand-green">{user.role === "admin" ? "Admin Dashboard" : "My Membership"}</Link>
                <button type="button" onClick={handleLogout} className="mt-2 w-full rounded-full border border-brand-green px-5 py-2.5 text-sm font-semibold text-brand-green">Logout</button>
              </>
            ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-brand-green px-5 py-2.5 text-sm font-semibold text-white">
              <User size={16} />
              Login / Register
            </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

// One side of the golden wreath around the "600+" badge.
function Laurel({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden width="17" height="34" viewBox="0 0 17 34" className={`shrink-0 text-amber-500 ${flip ? "-scale-x-100" : ""}`}>
      <path d="M15 32C6 28 2 18 8 5" fill="none" stroke="currentColor" strokeWidth="0.8" />
      {/* leaves: x, y, angle */}
      {[[9, 3, 40], [4, 7, -30], [9, 11, 50], [2, 14, -12], [8, 18, 40], [2, 22, -35], [9, 24, 20], [5, 29, -60], [12, 28, -5], [10, 33, -80]].map(([x, y, turn]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.2" ry="3" fill="currentColor" transform={`rotate(${turn} ${x} ${y})`} />
      ))}
    </svg>
  );
}
