import { createHash } from "node:crypto"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  Clock3,
  FileText,
  Home,
  LockKeyhole,
  MessageSquareOff,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { Metadata } from "next"
import BrandMark from "@/components/BrandMark"
import { getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Shared screening record",
  robots: { index: false, follow: false },
}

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

type UnavailableState = "missing" | "unconfigured" | "temporarily_unavailable" | "revoked" | "deleted" | "expired"

type UnavailablePresentation = {
  title: string
  description: string
  guidance: string
  icon: LucideIcon
  canRetry?: boolean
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

function unavailablePresentation(state: UnavailableState): UnavailablePresentation {
  switch (state) {
    case "revoked":
      return {
        title: "Access to this conversation has ended",
        description: "The person who shared this screening conversation has withdrawn access.",
        guidance: "If a review is still needed, ask the sender to create a new share link.",
        icon: LockKeyhole,
      }
    case "deleted":
      return {
        title: "This shared conversation was removed",
        description: "The original screening conversation has been deleted and can no longer be viewed.",
        guidance: "Contact the sender if you need a new summary of the observations.",
        icon: Trash2,
      }
    case "expired":
      return {
        title: "This share link has expired",
        description: "The access period for this screening conversation has ended.",
        guidance: "Ask the sender for a new link if the conversation still needs review.",
        icon: Clock3,
      }
    case "unconfigured":
      return {
        title: "Shared conversations are unavailable right now",
        description: "Vaakya cannot open this screening conversation at the moment.",
        guidance: "Please try again later or ask the sender to share the observations through an agreed care channel.",
        icon: AlertCircle,
        canRetry: true,
      }
    case "temporarily_unavailable":
      return {
        title: "We could not open this conversation",
        description: "The share link may still be active, but the conversation could not be loaded right now.",
        guidance: "Wait a moment and try again. If the problem continues, contact the sender.",
        icon: AlertCircle,
        canRetry: true,
      }
    default:
      return {
        title: "This shared conversation is unavailable",
        description: "The link may be incomplete, outdated, or no longer shared.",
        guidance: "Check that the full link was copied, or ask the sender for a new one.",
        icon: MessageSquareOff,
      }
  }
}

function formatSharedDate(value?: Date) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return {
    label: new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date),
    dateTime: date.toISOString(),
  }
}

function BrandHeader() {
  return (
    <header className="border-b border-line-faint bg-card/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Vaakya home" className="flex min-w-0 items-center gap-2.5 rounded-xl">
          <BrandMark className="h-10 w-10" />
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-[1.35rem] font-semibold leading-none text-espresso">Vaakya</span>
            <span className="mt-1 block text-[9px] font-extrabold uppercase tracking-[0.16em] text-taupe">
              Screening support
            </span>
          </span>
        </Link>

        <span className="inline-flex items-center gap-2 rounded-full border border-line-faint bg-oat px-3 py-2 text-[11px] font-extrabold text-taupe sm:text-xs">
          <LockKeyhole size={13} aria-hidden="true" />
          Read-only share
        </span>
      </div>
    </header>
  )
}

export default async function SharedChatPage({ params }: SharePageProps) {
  const { token } = await params
  const result = await getSharedChat(token)

  if (result.state !== "active") {
    const presentation = unavailablePresentation(result.state)
    const StateIcon = presentation.icon

    return (
      <div className="relative min-h-[100dvh] overflow-hidden bg-oat text-ink-body">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 top-8 h-[30rem] w-[30rem] rounded-full bg-peach/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -left-32 h-[26rem] w-[26rem] rounded-full bg-sage-wash/70 blur-3xl"
        />

        <BrandHeader />

        <main className="relative mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-6xl items-center px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="unavailable-title" className="panel mx-auto w-full max-w-xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-terra via-peach to-sage" aria-hidden="true" />
            <div className="px-6 py-8 text-center sm:px-10 sm:py-10">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-oat-deep text-taupe">
                <StateIcon size={23} aria-hidden="true" />
              </span>
              <p className="eyebrow eyebrow-bare mt-6">Shared screening conversation</p>
              <h1 id="unavailable-title" className="mx-auto mt-3 max-w-md text-[1.85rem] leading-tight sm:text-[2.15rem]">
                {presentation.title}
              </h1>
              <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-taupe sm:text-[15px]">
                {presentation.description}
              </p>

              <div className="mt-6 rounded-2xl border border-line-faint bg-oat px-4 py-4 text-left sm:px-5">
                <p className="flex items-start gap-3 text-sm leading-6 text-ink-body">
                  <ShieldCheck size={17} className="mt-1 shrink-0 text-sage" aria-hidden="true" />
                  <span>{presentation.guidance}</span>
                </p>
              </div>

              <div className="mt-7 flex flex-col-reverse justify-center gap-2.5 sm:flex-row">
                <Link href="/" className="btn-secondary w-full sm:w-auto">
                  <Home size={15} aria-hidden="true" />
                  Go to Vaakya
                </Link>
                {presentation.canRetry && (
                  <Link href={`/share/${encodeURIComponent(token)}`} className="btn-primary w-full sm:w-auto">
                    <RefreshCw size={15} aria-hidden="true" />
                    Try again
                  </Link>
                )}
              </div>
            </div>

            <div className="border-t border-line-faint bg-oat/80 px-6 py-4 text-center text-xs leading-5 text-taupe sm:px-10">
              Vaakya supports screening conversations. It does not provide a diagnosis or replace clinical evaluation.
            </div>
          </section>
        </main>
      </div>
    )
  }

  const messages = (result.chat.messages || []).filter((message) => message.content && message.status !== "error")
  const sharedDate = formatSharedDate(result.chat.updatedAt)
  const chatTitle = result.chat.title?.trim() || "Screening conversation"
  const messageLabel = `${messages.length} ${messages.length === 1 ? "message" : "messages"}`

  return (
    <div className="min-h-[100dvh] bg-oat text-ink-body">
      <a
        href="#shared-transcript"
        className="sr-only fixed left-4 top-4 z-[60] rounded-xl bg-espresso px-4 py-2.5 text-sm font-bold text-white focus:not-sr-only"
      >
        Skip to transcript
      </a>

      <BrandHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <section aria-labelledby="share-title" className="panel relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-terra via-peach to-sage" aria-hidden="true" />
          <div className="px-5 py-6 sm:px-7 sm:py-8 lg:px-9">
            <p className="eyebrow eyebrow-bare">
              <FileText size={13} aria-hidden="true" />
              Shared screening conversation
            </p>
            <h1 id="share-title" className="mt-4 max-w-3xl break-words text-[2rem] leading-[1.1] [overflow-wrap:anywhere] sm:text-[2.6rem]">
              {chatTitle}
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-taupe sm:text-[15px]">
              A read-only record of caregiver observations and Vaakya&apos;s screening-support responses, shared for review.
            </p>

            <dl className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line-faint bg-oat px-4 py-3.5">
                <dt className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-taupe">Access</dt>
                <dd className="mt-1.5 flex items-center gap-2 text-sm font-extrabold text-espresso">
                  <LockKeyhole size={14} className="text-sage" aria-hidden="true" />
                  Read only
                </dd>
              </div>
              <div className="rounded-2xl border border-line-faint bg-oat px-4 py-3.5">
                <dt className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-taupe">Transcript</dt>
                <dd className="mt-1.5 text-sm font-extrabold text-espresso">{messageLabel}</dd>
              </div>
              <div className="rounded-2xl border border-line-faint bg-oat px-4 py-3.5">
                <dt className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-taupe">Last updated</dt>
                <dd className="mt-1.5 flex items-center gap-2 text-sm font-extrabold text-espresso">
                  <Clock3 size={14} className="text-terra" aria-hidden="true" />
                  {sharedDate ? <time dateTime={sharedDate.dateTime}>{sharedDate.label}</time> : "Not available"}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section aria-label="Important context for this shared conversation" className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-card border border-sage/20 bg-sage-wash px-5 py-5 sm:px-6">
            <div className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card text-sage shadow-sm">
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-sans text-sm font-extrabold text-espresso">Screening, not diagnosis</h2>
                <p className="mt-1.5 text-sm leading-6 text-ink-body">
                  This conversation organizes reported observations. It cannot confirm or rule out a condition and should be considered alongside clinical history and a qualified clinician&apos;s evaluation.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-card border border-line-faint bg-peach-light px-5 py-5 sm:px-6">
            <div className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card text-terra-deep shadow-sm">
                <LockKeyhole size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-sans text-sm font-extrabold text-espresso">Handle shared information with care</h2>
                <p className="mt-1.5 text-sm leading-6 text-ink-body">
                  Anyone with this link can view the conversation while the link remains active. Use it only for the intended review, avoid forwarding it, and close it on shared devices.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="shared-transcript" aria-labelledby="transcript-title" className="panel mt-5 scroll-mt-6 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line-faint px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-terra-deep">Shared record</p>
              <h2 id="transcript-title" className="mt-1 font-sans text-lg font-extrabold text-espresso">
                Conversation transcript
              </h2>
            </div>
            <span className="stamp stamp-ok w-fit">
              <LockKeyhole size={12} aria-hidden="true" />
              Read only · {messageLabel}
            </span>
          </div>

          {messages.length === 0 ? (
            <div className="px-6 py-14 text-center sm:py-16" role="status">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-oat-deep text-taupe">
                <MessageSquareOff size={20} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-sans text-base font-extrabold text-espresso">No conversation to review</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-taupe">
                This shared screening session does not contain any completed messages. Ask the sender to share a conversation after observations have been recorded.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-line-faint" aria-label="Shared conversation messages">
              {messages.map((message, index) => {
                const fromCaregiver = message.role === "user"

                return (
                  <li key={message.id} className={fromCaregiver ? "bg-card" : "bg-peach-light/30"}>
                    <article className="grid min-w-0 gap-3 px-5 py-5 sm:px-7 sm:py-6 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-7">
                      <div className="flex items-center gap-3 md:items-start">
                        {fromCaregiver ? (
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-peach-light text-terra-deep">
                            <UserRound size={17} aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line-faint bg-card shadow-sm">
                            <BrandMark className="h-7 w-7" />
                          </span>
                        )}
                        <div className="min-w-0 pt-0.5">
                          <h3 className="font-sans text-sm font-extrabold text-espresso">
                            {fromCaregiver ? "Caregiver" : "Vaakya"}
                          </h3>
                          <p className="mt-0.5 text-[11px] font-semibold leading-4 text-taupe">
                            {fromCaregiver ? "Reported observation" : "Screening support"}
                          </p>
                        </div>
                      </div>

                      <div className="min-w-0 md:border-l md:border-line-faint md:pl-7">
                        <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-ink-body [overflow-wrap:anywhere]">
                          {message.content}
                        </p>
                        <span className="sr-only">Message {index + 1} of {messages.length}</span>
                      </div>
                    </article>
                  </li>
                )
              })}
            </ol>
          )}

          <div className="flex flex-col gap-2 border-t border-line-faint bg-oat/80 px-5 py-4 text-xs leading-5 text-taupe sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <span>End of shared transcript</span>
            <span className="font-semibold">Review the observations in their full clinical context.</span>
          </div>
        </section>

        <footer className="mt-8 flex flex-col gap-4 border-t border-line-faint px-1 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-xs leading-6 text-taupe">
            For urgent medical or safety concerns, contact local emergency services or a qualified clinician. Vaakya is not an emergency service.
          </p>
          <Link href="/" className="inline-flex w-fit items-center gap-2 rounded-lg text-sm font-extrabold text-terra-deep transition hover:text-terra">
            Visit Vaakya
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </footer>
      </main>
    </div>
  )
}
