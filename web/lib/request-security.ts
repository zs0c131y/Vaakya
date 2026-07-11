import "server-only"

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin")
  const fetchSite = request.headers.get("sec-fetch-site")
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
  const host = forwardedHost || request.headers.get("host")
  if (!origin) return fetchSite === "same-origin"
  try {
    const originUrl = new URL(origin)
    const requestUrl = new URL(request.url)
    return originUrl.origin === requestUrl.origin || Boolean(host && originUrl.host === host) || fetchSite === "same-origin"
  } catch {
    return false
  }
}
