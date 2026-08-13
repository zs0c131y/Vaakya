import { logServerError } from "@/lib/logging"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    const report = await request.json()
    const payload = report?.["csp-report"] || report
    const violatedDirective = typeof payload?.["violated-directive"] === "string"
      ? payload["violated-directive"].replace(/[^a-z-]/gi, "").slice(0, 80) || "unknown"
      : "unknown"
    logServerError(`csp_violation:${violatedDirective}`)
  } catch {
    logServerError("csp_violation:unparseable")
  }
  return new Response(null, { status: 204 })
}
