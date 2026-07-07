import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Bot, User } from "lucide-react"
import DownloadTranscriptButton from "@/components/DownloadTranscriptButton"
import LogoutButton from "@/components/LogoutButton"
import TranscriptLabelForm, { type ClinicianLabels } from "@/components/TranscriptLabelForm"
import { requireCurrentUser } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"
import type { ScreeningAnalysis } from "@/lib/screening"
import { recommendationLabel, scoreBreakdown } from "@/lib/transcript"

export const dynamic = "force-dynamic"

type TranscriptMessage = {
  id?: string
  role: "user" | "ai"
  content: string
  screening?: ScreeningAnalysis | null
}

type TranscriptDoc = {
  _id: string
  title?: string
  messages?: TranscriptMessage[]
  updatedAt?: Date
  createdAt?: Date
  deletedAt?: Date
  clinicianLabels?: ClinicianLabels
}

function formatDate(date?: Date) {
  if (!date) return "Unknown"
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

function latestScore(messages: TranscriptMessage[]) {
  return [...messages].reverse().find((message) => message.screening?.score)?.screening?.score || null
}

export default async function TranscriptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireCurrentUser()
  const { id: rawId } = await params
  const id = decodeURIComponent(rawId)
  const db = await getVaakyaDb()
  const transcript = await db.collection<TranscriptDoc>("chat_transcripts").findOne({ _id: id, deletedAt: { $exists: false } })

  if (!transcript) notFound()

  const messages = transcript.messages || []
  const score = latestScore(messages)
  const latestScreening = [...messages].reverse().find((message) => message.screening)?.screening || null
  const downloadableTranscript = {
    title: transcript.title,
    createdAt: transcript.createdAt?.getTime(),
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
      screening: message.screening || null,
    })),
  }

  return (
    <main className="min-h-[100dvh] bg-[#f7f4ee] text-ink-body">
      <header className="border-b border-black/10 bg-[#fffdf8]/86 px-5 py-4 backdrop-blur sm:px-7">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-sm font-black text-white">V</span>
            <span className="font-display text-xl text-ink-strong">Vaakya</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-muted sm:inline">{user.name}</span>
            <LogoutButton className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-4 text-sm font-bold text-ink-body transition hover:border-brand/30 hover:text-brand" />
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-7">
        <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-ink-muted hover:text-ink-strong">
          <ArrowLeft size={15} />
          Back to queue
        </Link>

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-brand">Transcript</p>
            <h1 className="mt-2 text-3xl leading-tight">{transcript.title || "Untitled screening"}</h1>
            <p className="mt-2 text-sm text-ink-muted">Captured {formatDate(transcript.createdAt)} &middot; Updated {formatDate(transcript.updatedAt)}</p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-72">
            <DownloadTranscriptButton transcript={downloadableTranscript} />
            {score && (
              <div className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm">
                <p className="flex items-center gap-1.5 font-black text-brand">
                  {score.needs_prompt_clinical_attention && <AlertTriangle size={14} className="text-[var(--warning)]" />}
                  {recommendationLabel(score.recommendation)}
                </p>
                <p className="text-xs text-ink-muted">{score.total_score}/{score.max_score} structured score</p>
                {score.recommendation_reason && <p className="mt-2 text-xs leading-5 text-ink-muted">{score.recommendation_reason}</p>}
                {latestScreening && (
                  <ul className="mt-2 space-y-1 border-t border-black/10 pt-2 text-xs leading-5 text-ink-muted">
                    {scoreBreakdown(latestScreening).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="surface-quiet p-8 text-center text-sm text-ink-muted">This transcript has no messages.</div>
          ) : (
            messages.map((message, index) => {
              const isCaregiver = message.role === "user"
              const messageScore = message.screening?.score
              return (
                <div key={message.id || index} className={`flex gap-3 ${isCaregiver ? "" : "flex-row-reverse"}`}>
                  <div
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                      isCaregiver ? "bg-[#31567a]/10 text-[#31567a]" : "bg-brand/10 text-brand"
                    }`}
                  >
                    {isCaregiver ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={`max-w-[80%] rounded-2xl border border-black/10 px-4 py-3 ${isCaregiver ? "bg-white" : "bg-[#fffdf8]"}`}>
                    <p className="prose-sm whitespace-pre-wrap">{message.content}</p>
                    {messageScore && (
                      <div className="mt-2 border-t border-black/10 pt-2 text-xs leading-5 text-ink-muted">
                        <p className="font-black text-ink-strong">Why this status</p>
                        {message.screening && (
                          <ul className="mt-1 space-y-1">
                            {scoreBreakdown(message.screening).map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        )}
                        <p className="mt-2 font-bold text-brand">
                          {recommendationLabel(messageScore.recommendation)} &middot; {messageScore.total_score}/{messageScore.max_score}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        <TranscriptLabelForm
          transcriptId={transcript._id}
          initialLabels={
            transcript.clinicianLabels
              ? {
                  ...transcript.clinicianLabels,
                  labeledAt: transcript.clinicianLabels.labeledAt ? new Date(transcript.clinicianLabels.labeledAt).toISOString() : undefined,
                }
              : null
          }
        />
      </section>
    </main>
  )
}
