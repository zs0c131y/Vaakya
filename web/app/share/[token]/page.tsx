import Link from "next/link"
import { MessageSquareOff, ShieldCheck } from "lucide-react"
import { formatMongoError, getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"

export const dynamic = "force-dynamic"

type SharedMessage = {
  id: string
  role: "user" | "ai"
  content: string
  status?: string
}

type ChatShareDocument = {
  token: string
  ownerClientId: string
  chatId: string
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

async function getSharedChat(token: string) {
  if (!token || token.length < 12) return { state: "missing" as const }
  if (!isMongoConfigured()) return { state: "unconfigured" as const }
  try {
    const db = await getVaakyaDb()
    const share = await db.collection<ChatShareDocument>("chat_shares").findOne({ token })

    if (!share) return { state: "missing" as const }
    if (share.revokedAt) return { state: share.revokedReason === "deleted" ? "deleted" as const : "revoked" as const }

    const chat = await db.collection<ChatTranscriptDocument>("chat_transcripts").findOne({ _id: `${share.ownerClientId}:${share.chatId}` })

    if (!chat) return { state: "missing" as const }
    return { state: "active" as const, chat }
  } catch (error) {
    console.error("Shared chat lookup error:", formatMongoError(error))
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
        : result.state === "unconfigured"
          ? "Shared chats are temporarily unavailable."
        : result.state === "temporarily_unavailable"
          ? "We could not load this shared chat right now. Please try again in a moment."
          : "This shared chat link is not available."

    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#f7f4ee] px-4 text-ink-body">
        <div className="surface max-w-md p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#101828] text-white">
            <MessageSquareOff size={20} />
          </div>
          <h1 className="mt-5 text-3xl">Shared chat unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">{copy}</p>
          <Link href="/" className="btn-primary mt-6">
            Go home
          </Link>
        </div>
      </main>
    )
  }

  const messages = (result.chat.messages || []).filter((message) => message.content && message.status !== "error")

  return (
    <main className="min-h-[100dvh] bg-[#f7f4ee] px-4 py-8 text-ink-body sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-ink-muted">Shared Vaakya chat</p>
            <h1 className="mt-2 text-3xl leading-tight">{result.chat.title || "Screening chat"}</h1>
          </div>
          <Link href="/" className="btn-secondary hidden sm:inline-flex">
            Vaakya
          </Link>
        </div>

        <div className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald-700/15 bg-emerald-50 px-4 py-3 text-sm leading-6 text-ink-body">
          <ShieldCheck size={17} className="mt-1 shrink-0 text-[var(--ok)]" />
          This is a shared transcript. It is not a diagnosis or clinical evaluation.
        </div>

        <div className="space-y-5">
          {messages.map((message) => (
            <article key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[76%] ${
                  message.role === "user"
                    ? "rounded-tr-md bg-[#101828] text-white"
                    : "rounded-tl-md border border-black/10 bg-[#fffdf8] text-ink-body"
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
