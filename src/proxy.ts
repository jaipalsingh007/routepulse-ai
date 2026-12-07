import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

const PUBLIC_PATHS = [
  "/login",
  "/track",
  "/report",
  "/RoutePulse_AI_Detailed_Project_Report.pdf",
  "/api/auth",
  "/api/track",
  "/api/health",
];

function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return false;
  return PUBLIC_PATHS.some((prefix) => pathname.startsWith(prefix));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/samples") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect drivers attempting to enter Admin/Planner/Fleet-only routes
  if (
    session.role === "DRIVER" &&
    (pathname.startsWith("/admin") ||
      pathname.startsWith("/planner") ||
      pathname.startsWith("/fleet") ||
      pathname.startsWith("/analytics") ||
      pathname.startsWith("/dashboard"))
  ) {
    return NextResponse.redirect(new URL("/driver", request.url));
  }

  // Restrict /admin page to ADMIN & FLEET_MANAGER
  if (
    pathname.startsWith("/admin") &&
    session.role !== "ADMIN" &&
    session.role !== "FLEET_MANAGER"
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
