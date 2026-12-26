import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteChrome from "@/components/SiteChrome";
import { ADMIN_SITE } from "@/lib/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AVAM Foundation — Together for a Better Tomorrow",
  description:
    "AVAM Foundation is a community-driven initiative to support education, families, and individuals in need. Join us to create opportunities and bring positive change to society.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {!ADMIN_SITE && <SiteChrome><Header /></SiteChrome>}
        <main className="flex flex-1 flex-col">{children}</main>
        {!ADMIN_SITE && <SiteChrome><Footer /></SiteChrome>}
      </body>
    </html>
  );
}
