import { recordChatConsent } from "@/lib/consent"
import { logServerError } from "@/lib/logging"
import { isSameOriginRequest } from "@/lib/request-security"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "This request could not be verified." }, { status: 403 })
  try {
    await recordChatConsent()
    return Response.json({ ok: true })
  } catch (error) {
    logServerError("chat_consent_record_failed", error)
    return Response.json({ error: "Consent could not be saved. Please try again." }, { status: 503 })
  }
}
