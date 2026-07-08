import { isSysaAuthenticated } from "@/lib/auth"
import { formatMongoError, getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatTranscriptDocument = {
  _id: string
  ownerClientId?: string
  chatId?: string
}

type ChatDeletionDocument = {
  ownerClientId: string
  chatId: string
  transcriptId: string
  deletedAt: Date
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { id } = await params
    const transcriptId = decodeURIComponent(id)
    const db = await getVaakyaDb()
    const transcript = await db.collection<ChatTranscriptDocument>("chat_transcripts").findOne({ _id: transcriptId })

    if (!transcript) return Response.json({ error: "Chat not found." }, { status: 404 })

    const ownerClientId = String(transcript.ownerClientId || "")
    const chatId = String(transcript.chatId || "")

    await Promise.all([
      db.collection<ChatTranscriptDocument>("chat_transcripts").deleteOne({ _id: transcriptId }),
      ownerClientId && chatId
        ? db.collection("chat_shares").deleteMany({ ownerClientId, chatId })
        : Promise.resolve({ deletedCount: 0 }),
      ownerClientId && chatId
        ? db.collection<ChatDeletionDocument>("chat_deletions").updateOne(
            { ownerClientId, chatId },
            { $set: { ownerClientId, chatId, transcriptId, deletedAt: new Date() } },
            { upsert: true },
          )
        : Promise.resolve({ upsertedCount: 0 }),
    ])

    return Response.json({ deleted: true })
  } catch (error) {
    console.error("Sysa chat delete error:", formatMongoError(error))
    return Response.json({ error: "Chat could not be deleted." }, { status: 500 })
  }
}
