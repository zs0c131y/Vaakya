import { isSysaAuthenticated } from "@/lib/auth"
import { buildClassifierExportRecord, toJsonl, type ClassifierExportSourceDoc } from "@/lib/classifier-export"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const db = await getVaakyaDb()
    const docs = await db
      .collection("chat_transcripts")
      .find({ clinicianLabels: { $exists: true }, deletedAt: { $exists: false } })
      .project({ _id: 1, sessionType: 1, createdAt: 1, clinicianLabels: 1, researchView: 1 })
      .toArray()

    const records = docs
      .map((doc) => buildClassifierExportRecord({ ...(doc as unknown as ClassifierExportSourceDoc), _id: String(doc._id) }))
      .filter((record): record is NonNullable<typeof record> => Boolean(record))

    console.log(JSON.stringify({ level: "info", event: "classifier_export", labeledCount: docs.length, exportedCount: records.length }))

    return new Response(toJsonl(records), {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson",
        "Content-Disposition": `attachment; filename="vaakya-training-export-${new Date().toISOString().slice(0, 10)}.jsonl"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "classifier_export_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Training data could not be exported." }, { status: 500 })
  }
}
