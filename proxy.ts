import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "@/lib/auth";

const supportedLocales = ["en", "mr"];
const defaultLocale = "en";

const publicPaths = ["/login", "/register", "/pricing"];

function getLocaleFromPath(pathname: string) {
  const segments = pathname.split("/");
  const potentialLocale = segments[1];
  if (supportedLocales.includes(potentialLocale)) {
    return potentialLocale;
  }
  return null;
}

function getPreferredLocale(request: NextRequest) {
  const cookieLocale = request.cookies.get("preferred_locale")?.value;
  if (cookieLocale && supportedLocales.includes(cookieLocale)) {
    return cookieLocale;
  }

  const acceptLang = request.headers.get("accept-language") || "";
  if (acceptLang.includes("mr")) return "mr";
  return defaultLocale;
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  const locale = getLocaleFromPath(pathname);

  if (!locale) {
    const preferredLocale = getPreferredLocale(request);
    request.nextUrl.pathname = `/${preferredLocale}${pathname}`;
    return NextResponse.redirect(request.nextUrl);
  }

  const pathWithoutLocale = pathname.replace(`/${locale}`, "") || "/";

  const isPublicPath = publicPaths.some(
    (p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(p + "/")
  );

  const cookie = request.cookies.get("session")?.value;
  const session = await decrypt(cookie);

  if (!isPublicPath && pathWithoutLocale !== "/" && !session?.userId) {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.nextUrl));
  }

  if (isPublicPath && session?.userId) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.png$|.*\\.ico$).*)"],
};
