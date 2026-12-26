import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from "@/components/icons/SocialIcons";
import { FACEBOOK_URL, INSTAGRAM_URL, NAV_LINKS } from "@/lib/navigation";

const SOCIALS = [
  { label: "Instagram", icon: InstagramIcon, href: INSTAGRAM_URL },
  { label: "Facebook", icon: FacebookIcon, href: FACEBOOK_URL },
  { label: "YouTube", icon: YoutubeIcon, href: "#" },
  { label: "LinkedIn", icon: LinkedinIcon, href: "#" },
];

export default function Footer() {
  return (
    <footer className="mt-8 border-t border-black/5 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
        <div className="flex flex-col items-center gap-2 text-center lg:items-start lg:text-left">
          <div className="flex items-center gap-2">
            <Image src="/images/logo.png" alt="AVAM Foundation logo" width={36} height={36} />
            <span className="font-display text-lg font-bold text-brand-green">
              AVAM FOUNDATION
            </span>
          </div>
          <p className="text-xs text-neutral-400">Together for a Better Tomorrow</p>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-neutral-600">
          {NAV_LINKS.map((link) => (
            <Link key={link.label} href={link.href} className="hover:text-brand-green">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {SOCIALS.map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              target={href === "#" ? undefined : "_blank"}
              rel="noopener noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-white transition-colors hover:bg-brand-green"
              aria-label={label}
            >
              <Icon size={16} />
            </a>
          ))}
        </div>
      </div>

      <div className="border-t border-black/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-neutral-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="text-center sm:text-left">© 2024 AVAM Foundation. All rights reserved.</p>
          <p className="font-semibold">Developed by KVS Solutions Pvt. Ltd.</p>
          <p className="flex items-center gap-1">
            Together for a Better Tomorrow
            <Heart size={12} className="fill-brand-green text-brand-green" />
          </p>
        </div>
      </div>
    </footer>
  );
}
