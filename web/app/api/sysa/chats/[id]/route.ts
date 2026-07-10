import { isSysaAuthenticated } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatTranscriptDocument = {
  _id: string
  ownerSessionHash?: string
  ownerClientId?: string
  chatId?: string
  title?: string
  messages?: { id?: string; role?: "user" | "ai"; content?: string; screening?: unknown }[]
  createdAt?: Date
  updatedAt?: Date
  insertedAt?: Date
  deletedAt?: Date
}

type ChatDeletionDocument = {
  ownerSessionHash?: string
  ownerClientId: string
  chatId: string
  transcriptId: string
  deletedAt: Date
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { id } = await params
    const transcriptId = decodeURIComponent(id)
    const db = await getVaakyaDb()
    const transcript = await db.collection<ChatTranscriptDocument>("chat_transcripts").findOne({ _id: transcriptId })

    if (!transcript) return Response.json({ error: "Chat not found." }, { status: 404 })

    return Response.json({
      chat: {
        ...transcript,
        _id: String(transcript._id),
        messageCount: Array.isArray(transcript.messages) ? transcript.messages.length : 0,
      },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_chat_fetch_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Chat could not be opened." }, { status: 500 })
  }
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
    const ownerSessionHash = String(transcript.ownerSessionHash || ownerClientId || "")
    const chatId = String(transcript.chatId || "")

    await Promise.all([
      db.collection<ChatTranscriptDocument>("chat_transcripts").deleteOne({ _id: transcriptId }),
      ownerClientId && chatId
        ? db.collection("chat_shares").deleteMany({ ownerClientId, chatId })
        : Promise.resolve({ deletedCount: 0 }),
      ownerClientId && chatId
        ? db.collection<ChatDeletionDocument>("chat_deletions").updateOne(
            { ownerSessionHash, chatId },
            { $set: { ownerSessionHash, ownerClientId, chatId, transcriptId, deletedAt: new Date() } },
            { upsert: true },
          )
        : Promise.resolve({ upsertedCount: 0 }),
    ])

    return Response.json({ deleted: true })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_chat_delete_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Chat could not be deleted." }, { status: 500 })
  }
}
