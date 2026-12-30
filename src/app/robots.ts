import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";
import { ADMIN_SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // the admin website stays out of search completely
  if (ADMIN_SITE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    // private pages and private files
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/photo", "/api/fee-proof", "/profile", "/my-club", "/donate", "/receipt", "/volunteer"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
