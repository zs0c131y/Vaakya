import { requireCurrentUser } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const TRI_STATE = ["yes", "no", "uncertain"]
const SEVERITY = ["none", "mild", "moderate", "severe"]

type RouteContext = {
  params: Promise<{ id: string }>
}

type ChatTranscriptDocument = {
  _id: string
  deletedAt?: Date
  clinicianLabels?: unknown
}

export async function PATCH(req: Request, context: RouteContext) {
  const { user } = await requireCurrentUser()
  if (user.role === "researcher") {
    return Response.json({ error: "Clinical labels can only be saved by clinician reviewers." }, { status: 403 })
  }

  try {
    const { id: rawId } = await context.params
    const id = decodeURIComponent(rawId)
    const body = await req.json()

    const confirmedAsd = TRI_STATE.includes(body.confirmed_asd) ? body.confirmed_asd : null
    const referralNeeded = TRI_STATE.includes(body.referral_needed) ? body.referral_needed : null
    const severityLevel = SEVERITY.includes(body.severity_level) ? body.severity_level : null
    const validatedInstrument = typeof body.validated_instrument === "string" ? body.validated_instrument.trim().slice(0, 200) : ""
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : ""

    const db = await getVaakyaDb()
    const result = await db.collection<ChatTranscriptDocument>("chat_transcripts").updateOne(
      { _id: id, deletedAt: { $exists: false } },
      {
        $set: {
          clinicianLabels: {
            confirmed_asd: confirmedAsd,
            referral_needed: referralNeeded,
            severity_level: severityLevel,
            validated_instrument: validatedInstrument,
            notes,
            labeledBy: { id: user._id.toString(), name: user.name, email: user.email },
            labeledAt: new Date(),
          },
        },
      },
    )

    if (result.matchedCount === 0) {
      return Response.json({ error: "Transcript not found." }, { status: 404 })
    }

    return Response.json({ ok: true })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "transcript_label_save_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Labels could not be saved." }, { status: 500 })
  }
}
