import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_SITE } from "@/lib/site";

// The admin website has only these pages; everything else leads to the photo panel.
const ALLOWED = /^\/(login|admin\/media|api\/me|api\/media\/\d+)\/?$/;

export function proxy(request: NextRequest) {
  if (!ADMIN_SITE || ALLOWED.test(request.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/media", request.url));
}

// leave Next's own files and the pictures alone
export const config = { matcher: ["/((?!_next/|images/|icon.png).*)"] };
