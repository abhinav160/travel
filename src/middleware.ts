import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decrypt } from "@/lib/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Define route protection categories
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/register");
  const isProtectedRoute = pathname.startsWith("/dashboard") || 
                            pathname.startsWith("/trips") || 
                            pathname.startsWith("/messages") || 
                            pathname.startsWith("/admin");

  const sessionCookie = request.cookies.get("session")?.value;

  let session = null;
  if (sessionCookie) {
    session = await decrypt(sessionCookie);
  }

  // Redirect authenticated users away from login/register to dashboard
  if (isAuthRoute && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Redirect unauthenticated users away from protected routes to login
  if (isProtectedRoute && !session) {
    const loginUrl = new URL("/login", request.url);
    // Keep track of original destination to redirect after login
    loginUrl.searchParams.set("callbackUrl", pathname);
    
    // Clear invalid session cookie if it exists
    const response = NextResponse.redirect(loginUrl);
    if (sessionCookie) {
      response.cookies.delete("session");
    }
    return response;
  }

  // Admin route protection
  if (pathname.startsWith("/admin") && session?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

// Matching paths config
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/trips/:path*",
    "/messages/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
