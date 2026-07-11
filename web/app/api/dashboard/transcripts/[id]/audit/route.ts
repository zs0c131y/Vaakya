import { requireCurrentUser } from "@/lib/auth"
import { recordCaseAudit, reviewerAuditActor } from "@/lib/case-audit"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = { params: Promise<{ id: string }> }
type TranscriptReference = { _id: string; deletedAt?: Date }

export async function POST(_request: Request, context: RouteContext) {
  const { user } = await requireCurrentUser()
  try {
    const { id: rawId } = await context.params
    const id = decodeURIComponent(rawId)
    const db = await getVaakyaDb()
    const transcript = await db.collection<TranscriptReference>("chat_transcripts").findOne({ _id: id, deletedAt: { $exists: false } }, { projection: { _id: 1 } })
    if (!transcript) return Response.json({ error: "Transcript not found." }, { status: 404 })

    await recordCaseAudit(db, {
      caseId: id,
      action: "exported",
      actor: reviewerAuditActor(user),
      reason: user.role === "researcher" ? "Downloaded a de-identified research transcript." : "Downloaded the case transcript.",
      metadata: { deidentified: user.role === "researcher" },
    })
    return Response.json({ ok: true })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "case_audit_export_record_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "The export could not be recorded." }, { status: 500 })
  }
}
