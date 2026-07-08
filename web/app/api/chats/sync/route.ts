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

type ChatDeletionDocument = {
  ownerClientId: string
  chatId: string
  deletedAt: Date
}

const MAX_MESSAGES = 120
const MAX_MESSAGE_CHARS = 6000
const MAX_SCREENING_BYTES = 60000

function cleanText(value: unknown, max = MAX_MESSAGE_CHARS) {
  return String(value || "").trim().slice(0, max)
}

function boundedJson(value: unknown, maxBytes = MAX_SCREENING_BYTES) {
  if (!value) return null
  const serialized = JSON.stringify(value)
  if (serialized.length > maxBytes) return null
  return value
}

function cleanChat(chat: ChatTranscript) {
  return {
    id: cleanText(chat.id, 120),
    title: cleanText(chat.title || "New screening", 160),
    createdAt: Number(chat.createdAt || Date.now()),
    messages: Array.isArray(chat.messages)
      ? chat.messages.slice(-MAX_MESSAGES).map((message) => ({
          id: cleanText(message.id, 120),
          role: message.role === "user" ? "user" : "ai",
          type: "text" as const,
          content: cleanText(message.content),
          status: message.status === "streaming" || message.status === "error" ? message.status : "done",
          screening: boundedJson(message.screening),
        }))
        .filter((message) => message.id && message.content)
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
    const removed = await db.collection<ChatDeletionDocument>("chat_deletions").findOne({
      ownerClientId: clientId,
      chatId: transcript.id,
    })
    if (removed) {
      return new Response(JSON.stringify({ deleted: true, chatId: transcript.id }), {
        status: 410,
        headers: { "Content-Type": "application/json" },
      })
    }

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
