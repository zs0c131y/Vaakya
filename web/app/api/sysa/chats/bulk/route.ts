import { getSysaAccount, getSysaSession } from "@/lib/auth"
import { recordCaseAudit, reviewerAuditActor } from "@/lib/case-audit"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatTranscriptDocument = {
  _id: string
  ownerSessionHash?: string
  ownerClientId?: string
  chatId?: string
}

type ChatDeletionDocument = {
  ownerSessionHash?: string
  ownerClientId: string
  chatId: string
  transcriptId: string
  deletedAt: Date
}

export async function POST(req: Request) {
  const session = await getSysaSession()
  if (!session) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { ids } = (await req.json()) as { ids?: unknown }
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 200) {
      return Response.json({ error: "Select between 1 and 200 chats to delete." }, { status: 400 })
    }
    const transcriptIds = Array.from(new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0)))
    if (transcriptIds.length < 1) return Response.json({ error: "No valid chats were selected." }, { status: 400 })

    const db = await getVaakyaDb()
    const transcripts = await db
      .collection<ChatTranscriptDocument>("chat_transcripts")
      .find({ _id: { $in: transcriptIds } })
      .toArray()

    const account = await getSysaAccount(session)
    const actor = reviewerAuditActor({ _id: session._id, name: account.name, role: "admin" })

    await Promise.all(
      transcripts.map(async (transcript) => {
        const ownerClientId = String(transcript.ownerClientId || "")
        const ownerSessionHash = String(transcript.ownerSessionHash || ownerClientId || "")
        const chatId = String(transcript.chatId || "")

        await Promise.all([
          db.collection<ChatTranscriptDocument>("chat_transcripts").deleteOne({ _id: transcript._id }),
          ownerClientId && chatId
            ? db.collection("chat_shares").deleteMany({ ownerClientId, chatId })
            : Promise.resolve({ deletedCount: 0 }),
          ownerClientId && chatId
            ? db.collection<ChatDeletionDocument>("chat_deletions").updateOne(
                { ownerSessionHash, chatId },
                { $set: { ownerSessionHash, ownerClientId, chatId, transcriptId: transcript._id, deletedAt: new Date() } },
                { upsert: true },
              )
            : Promise.resolve({ upsertedCount: 0 }),
          recordCaseAudit(db, {
            caseId: transcript._id,
            action: "deleted",
            actor,
            reason: "Deleted the case from administration (bulk action).",
          }),
        ])
      }),
    )

    return Response.json({ deleted: transcripts.length })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_chats_bulk_delete_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Chats could not be deleted." }, { status: 500 })
  }
}
