import { formatMongoError, getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type TranscriptMessage = {
  id: string
  role: "user" | "ai"
  type: "text"
  content: string
  status?: "streaming" | "done" | "error"
  screening?: unknown
}

type ChatTranscript = {
  id: string
  title: string
  messages: TranscriptMessage[]
  createdAt: number
}

type SyncRequest = {
  clientId?: string
  consentAccepted?: boolean
  chat?: ChatTranscript
}

type ChatTranscriptDocument = {
  _id: string
  ownerClientId: string
  chatId: string
  title: string
  messages: ReturnType<typeof cleanChat>["messages"]
  createdAt: Date
  consentAccepted: boolean
  updatedAt: Date
  insertedAt: Date
  deletedAt?: Date
}

function cleanChat(chat: ChatTranscript) {
  return {
    id: String(chat.id || ""),
    title: String(chat.title || "New screening").slice(0, 160),
    createdAt: Number(chat.createdAt || Date.now()),
    messages: Array.isArray(chat.messages)
      ? chat.messages.map((message) => ({
          id: String(message.id || ""),
          role: message.role === "user" ? "user" : "ai",
          type: "text" as const,
          content: String(message.content || ""),
          status: message.status || "done",
          screening: message.screening || null,
        }))
      : [],
  }
}

export async function POST(req: Request) {
  if (!isMongoConfigured()) {
    return new Response(JSON.stringify({ error: "Transcript saving is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { clientId, chat, consentAccepted = false } = (await req.json()) as SyncRequest
    if (!clientId || !chat?.id) {
      return new Response(JSON.stringify({ error: "clientId and chat are required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const db = await getVaakyaDb()
    const now = new Date()
    const transcript = cleanChat(chat)
    await db.collection<ChatTranscriptDocument>("chat_transcripts").updateOne(
      { _id: `${clientId}:${transcript.id}` },
      {
        $set: {
          ownerClientId: clientId,
          chatId: transcript.id,
          title: transcript.title,
          messages: transcript.messages,
          createdAt: new Date(transcript.createdAt),
          consentAccepted,
          updatedAt: now,
        },
        $setOnInsert: { insertedAt: now },
      },
      { upsert: true },
    )

    return new Response(JSON.stringify({ saved: true }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Chat sync error:", formatMongoError(error))
    return new Response(JSON.stringify({ error: "Chat transcript could not be saved." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

export async function DELETE(req: Request) {
  if (!isMongoConfigured()) {
    return new Response(JSON.stringify({ error: "Transcript deletion is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { clientId, chatId } = (await req.json()) as { clientId?: string; chatId?: string }
    if (!clientId || !chatId) {
      return new Response(JSON.stringify({ error: "clientId and chatId are required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const db = await getVaakyaDb()
    await db
      .collection<ChatTranscriptDocument>("chat_transcripts")
      .updateOne({ _id: `${clientId}:${chatId}` }, { $set: { deletedAt: new Date() } })

    return new Response(JSON.stringify({ deleted: true }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Chat delete error:", formatMongoError(error))
    return new Response(JSON.stringify({ error: "Chat transcript could not be deleted." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
