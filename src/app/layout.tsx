import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteChrome from "@/components/SiteChrome";
import { FACEBOOK_URL, INSTAGRAM_URL } from "@/lib/navigation";
import { SITE } from "@/lib/seo";
import { ADMIN_SITE } from "@/lib/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const TITLE = "AVAM Foundation — Together for a Better Tomorrow";
const DESCRIPTION = "AVAM Foundation is a community-driven initiative to support education, families, and individuals in need. Join us to create opportunities and bring positive change to society.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "AVAM Foundation",
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "AVAM Foundation", locale: "en_IN", url: "./", images: [{ url: "/images/share.png", width: 1200, height: 630, alt: "AVAM Foundation" }] },
  twitter: { card: "summary_large_image", images: ["/images/share.png"] },
  robots: ADMIN_SITE ? { index: false, follow: false } : undefined,
};

// tells search engines the organisation's name and logo
const ORGANISATION = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "NGO", "@id": `${SITE}/#organisation`, name: "AVAM Foundation", url: SITE, logo: `${SITE}/images/logo.png`, slogan: "Together for a Better Tomorrow", description: DESCRIPTION, sameAs: [INSTAGRAM_URL, FACEBOOK_URL] },
    { "@type": "WebSite", name: "AVAM Foundation", url: SITE, publisher: { "@id": `${SITE}/#organisation` } },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {!ADMIN_SITE && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANISATION) }} />}
        {!ADMIN_SITE && <SiteChrome><Header /></SiteChrome>}
        <main className="flex flex-1 flex-col">{children}</main>
        {!ADMIN_SITE && <SiteChrome><Footer /></SiteChrome>}
      </body>
    </html>
  );
}
