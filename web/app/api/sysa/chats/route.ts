import { isSysaAuthenticated } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatTranscriptDocument = {
  _id: string
  ownerClientId?: string
  chatId?: string
  title?: string
  messages?: unknown[]
  createdAt?: Date
  updatedAt?: Date
  insertedAt?: Date
  deletedAt?: Date
  sessionType?: "chat" | "isaa_questionnaire"
  isaa?: unknown
  clinicianLabels?: { labeledAt?: Date } | null
}

export async function GET() {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const db = await getVaakyaDb()
    const chats = await db
      .collection<ChatTranscriptDocument>("chat_transcripts")
      .aggregate([
        { $sort: { updatedAt: -1, insertedAt: -1 } },
        { $limit: 100 },
        {
          $project: {
            _id: 1,
            ownerClientId: 1,
            chatId: 1,
            title: 1,
            createdAt: 1,
            updatedAt: 1,
            insertedAt: 1,
            deletedAt: 1,
            sessionType: 1,
            "isaa.outcome": 1,
            "clinicianLabels.labeledAt": 1,
            messageCount: { $size: { $ifNull: ["$messages", []] } },
          },
        },
      ])
      .toArray()

    return Response.json({
      chats: chats.map((chat) => ({
        ...chat,
        _id: String(chat._id),
      })),
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_chats_fetch_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Chats could not be loaded." }, { status: 500 })
  }
}
