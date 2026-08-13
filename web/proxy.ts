import { NextResponse, type NextRequest } from "next/server"

const SENSITIVE_PATHS = ["/dashboard", "/sysa", "/share/", "/login", "/change-password", "/forgot-password", "/reset-password"]
const isDevelopment = process.env.NODE_ENV === "development"

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers)
  const nonce = crypto.randomUUID().replace(/-/g, "")
  requestHeaders.set("x-csp-nonce", nonce)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "media-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "upgrade-insecure-requests",
      "report-uri /api/csp-report",
      "report-to vaakya-csp",
    ].join("; "),
  )
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set(
    "Report-To",
    JSON.stringify({ group: "vaakya-csp", max_age: 10886400, endpoints: [{ url: new URL("/api/csp-report", request.url).toString() }] }),
  )
  if (!isDevelopment) response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("Permissions-Policy", "camera=(), geolocation=(), payment=(), usb=()")
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin")
  if (SENSITIVE_PATHS.some((path) => request.nextUrl.pathname === path || request.nextUrl.pathname.startsWith(path))) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0")
  }
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets/).*)"],
}
