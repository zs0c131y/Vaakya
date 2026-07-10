import { createHash } from "node:crypto"
import Link from "next/link"
import { MessageSquareOff, ShieldCheck } from "lucide-react"
import { getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"

export const dynamic = "force-dynamic"

type SharedMessage = {
  id: string
  role: "user" | "ai"
  content: string
  status?: string
}

type ChatShareDocument = {
  tokenHash?: string
  ownerSessionHash?: string
  ownerClientId?: string
  chatId: string
  expiresAt?: Date
  revokedAt?: Date | null
  revokedReason?: "revoked" | "deleted" | null
}

type ChatTranscriptDocument = {
  _id: string
  title: string
  messages: SharedMessage[]
  updatedAt?: Date
}

type SharePageProps = {
  params: Promise<{ token: string }>
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

async function getSharedChat(token: string) {
  if (!token || token.length < 12) return { state: "missing" as const }
  if (!isMongoConfigured()) return { state: "unconfigured" as const }
  try {
    const db = await getVaakyaDb()
    const now = new Date()
    const share = await db.collection<ChatShareDocument>("chat_shares").findOne({
      tokenHash: hashToken(token),
      revokedAt: null,
      expiresAt: { $gt: now },
    })

    if (!share) return { state: "missing" as const }
    if (share.revokedAt) return { state: share.revokedReason === "deleted" ? "deleted" as const : "revoked" as const }
    if (share.expiresAt && share.expiresAt <= now) return { state: "expired" as const }

    const ownerKey = share.ownerSessionHash || share.ownerClientId
    if (!ownerKey) return { state: "missing" as const }

    const chat = await db.collection<ChatTranscriptDocument>("chat_transcripts").findOne({ _id: `${ownerKey}:${share.chatId}` })

    if (!chat) return { state: "missing" as const }
    return { state: "active" as const, chat }
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "shared_chat_lookup_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return { state: "temporarily_unavailable" as const }
  }
}

export default async function SharedChatPage({ params }: SharePageProps) {
  const { token } = await params
  const result = await getSharedChat(token)

  if (result.state !== "active") {
    const copy =
      result.state === "revoked"
        ? "This shared chat link has been revoked."
        : result.state === "deleted"
          ? "This chat was deleted, so its shared link is no longer available."
        : result.state === "expired"
          ? "This shared chat link has expired."
        : result.state === "unconfigured"
          ? "Shared chats are temporarily unavailable."
        : result.state === "temporarily_unavailable"
          ? "We could not load this shared chat right now. Please try again in a moment."
          : "This shared chat link is not available."

    return (
      <main className="grid min-h-[100dvh] place-items-center bg-oat px-4 text-ink-body">
        <div className="panel max-w-md p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-el bg-oat-deep text-taupe">
            <MessageSquareOff size={20} />
          </span>
          <h1 className="mt-5 font-display text-[1.6rem]">Shared chat unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-taupe">{copy}</p>
          <Link href="/" className="btn-primary mt-6">
            Go home
          </Link>
        </div>
      </main>
    )
  }

  const messages = (result.chat.messages || []).filter((message) => message.content && message.status !== "error")

  return (
    <main className="min-h-[100dvh] bg-oat px-4 py-10 text-ink-body sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Shared Vaakya chat</p>
            <h1 className="mt-3 font-display text-[1.8rem] leading-tight">{result.chat.title || "Screening chat"}</h1>
          </div>
          <Link href="/" className="btn-secondary hidden shrink-0 sm:inline-flex">
            Vaakya
          </Link>
        </div>

        <div className="note-ok mb-8">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[var(--sage)]" />
          This is a shared transcript. It is not a diagnosis or clinical evaluation.
        </div>

        <div className="space-y-5">
          {messages.map((message) => (
            <article key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "user" ? (
                <div className="max-w-[86%] rounded-card rounded-tr-md border-[1.5px] border-terra/35 bg-card px-4 py-3 sm:max-w-[72%]">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-espresso">{message.content}</p>
                </div>
              ) : (
                <div className="max-w-[92%] rounded-card rounded-tl-md bg-peach-light px-4 py-3.5 sm:max-w-[80%]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-terra-deep">Vaakya</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-ink-body">{message.content}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
