import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Bot, HelpCircle, User } from "lucide-react"
import DashboardSidebar from "@/components/DashboardSidebar"
import DownloadTranscriptButton from "@/components/DownloadTranscriptButton"
import TranscriptLabelForm, { type ClinicianLabels } from "@/components/TranscriptLabelForm"
import { requireCurrentUser } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"
import type { ScreeningAnalysis, ScreeningDomain } from "@/lib/screening"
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

const DOMAIN_LABELS: Record<ScreeningDomain, string> = {
  social_communication: "Social communication",
  language_communication: "Language & communication",
  restricted_repetitive: "Restricted & repetitive behavior",
  sensory: "Sensory",
  emotional_regulation: "Emotional regulation",
  adaptive_functioning: "Adaptive functioning",
}

const RED_FLAG_LABELS: Record<string, string> = {
  language_regression: "Language regression",
  skill_regression: "Skill regression",
  self_harm_or_safety_risk: "Self-harm or safety risk",
  major_daily_impairment: "Major daily impairment",
}

function formatDate(date?: Date) {
  if (!date) return "Unknown"
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

function strengthBadge(strength: string) {
  if (strength === "strong") return "stamp stamp-danger"
  if (strength === "moderate") return "stamp stamp-terra"
  if (strength === "mild") return "stamp"
  return "stamp"
}

export default async function TranscriptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireCurrentUser()
  const { id: rawId } = await params
  const id = decodeURIComponent(rawId)
  const db = await getVaakyaDb()
  const transcript = await db.collection<TranscriptDoc>("chat_transcripts").findOne({ _id: id, deletedAt: { $exists: false } })

  if (!transcript) notFound()

  const messages = transcript.messages || []
  const latestScreening = [...messages].reverse().find((message) => message.screening)?.screening || null
  const score = latestScreening?.score || null
  const extraction = latestScreening?.extraction || null
  const triggeredRedFlags = extraction
    ? Object.entries(extraction.red_flags).filter(([, value]) => value)
    : []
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
    <div className="flex min-h-[100dvh] flex-col bg-oat text-ink-body lg:flex-row">
      <DashboardSidebar active="queue" userName={user.name} />

      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <Link href="/dashboard" className="link-quiet inline-flex items-center gap-2 no-underline">
              <ArrowLeft size={14} />
              <span className="underline decoration-[var(--line)] underline-offset-4">Back to queue</span>
            </Link>
            <DownloadTranscriptButton transcript={downloadableTranscript} />
          </div>

          <div className="mb-8">
            <p className="eyebrow">Session record</p>
            <h1 className="mt-3 font-display text-[1.8rem] leading-tight sm:text-[2.2rem]">
              {transcript.title || "Untitled screening"}
            </h1>
            <p className="mt-2 text-xs font-semibold text-taupe">
              Captured {formatDate(transcript.createdAt)} · Updated {formatDate(transcript.updatedAt)}
            </p>
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.9fr)]">
            {/* Left: the narrative */}
            <section className="panel overflow-hidden" aria-label="Conversation transcript">
              <div className="border-b border-line-faint px-5 py-4">
                <h2 className="text-base font-extrabold text-espresso">The narrative</h2>
                <p className="mt-0.5 text-xs text-taupe">Raw caregiver conversation, in order.</p>
              </div>
              <div className="max-h-[70dvh] space-y-5 overflow-y-auto p-5">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-taupe">This transcript has no messages.</p>
                ) : (
                  messages.map((message, index) => {
                    const isCaregiver = message.role === "user"
                    return (
                      <div key={message.id || index} className={`flex gap-3 ${isCaregiver ? "" : "flex-row-reverse"}`}>
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                            isCaregiver ? "bg-oat-deep text-taupe-dark" : "bg-peach text-terra-deep"
                          }`}
                        >
                          {isCaregiver ? <User size={15} /> : <Bot size={15} />}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-card px-4 py-3 ${
                            isCaregiver
                              ? "rounded-tl-md border-[1.5px] border-terra/30 bg-oat"
                              : "rounded-tr-md bg-peach-light"
                          }`}
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">
                            {isCaregiver ? "Caregiver" : "Vaakya"}
                          </p>
                          <p className="prose-sm mt-1 whitespace-pre-wrap">{message.content}</p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </section>

            {/* Right: the evidence */}
            <section className="space-y-5" aria-label="Structured evidence">
              {triggeredRedFlags.length > 0 && (
                <div className="rounded-card border border-crimson/30 bg-crimson-wash p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-crimson">
                    <AlertTriangle size={16} />
                    Red flags detected
                  </p>
                  <ul className="mt-2 space-y-1 pl-6 text-sm leading-6 text-crimson">
                    {triggeredRedFlags.map(([key]) => (
                      <li key={key} className="list-disc">
                        {RED_FLAG_LABELS[key] || key}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {score ? (
                <div className="panel p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-taupe">AI recommendation</p>
                      <p className="mt-1 font-display text-xl font-semibold text-espresso">
                        {recommendationLabel(score.recommendation)}
                      </p>
                    </div>
                    <span
                      className={
                        score.recommendation === "prompt_referral" ? "stamp stamp-danger" : "stamp stamp-terra"
                      }
                    >
                      {score.total_score}/{score.max_score}
                    </span>
                  </div>
                  {score.recommendation_reason && (
                    <p className="mt-3 text-sm leading-6 text-taupe-dark">{score.recommendation_reason}</p>
                  )}
                  {latestScreening && (
                    <div className="mt-4 rounded-el bg-oat p-4">
                      <p className="text-xs font-extrabold text-espresso">Why this status</p>
                      <ul className="mt-2 space-y-1 text-xs leading-5 text-taupe-dark">
                        {scoreBreakdown(latestScreening).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="panel p-6 text-center text-sm text-taupe">
                  No structured score has been generated for this session yet.
                </div>
              )}

              {extraction && (
                <div className="panel overflow-hidden">
                  <div className="border-b border-line-faint px-5 py-4">
                    <h2 className="text-base font-extrabold text-espresso">Clinical domains</h2>
                    <p className="mt-0.5 text-xs text-taupe">
                      Extracted evidence, with the caregiver&apos;s own words preserved.
                    </p>
                  </div>
                  <div className="divide-y divide-[var(--line-faint)]">
                    {(Object.keys(DOMAIN_LABELS) as ScreeningDomain[]).map((domain) => {
                      const evidence = extraction.domains[domain]
                      if (!evidence) return null
                      return (
                        <div key={domain} className="px-5 py-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-extrabold text-espresso">{DOMAIN_LABELS[domain]}</p>
                            <span className={strengthBadge(evidence.strength)}>
                              {evidence.present ? evidence.strength : "none"}
                            </span>
                          </div>
                          {evidence.indicators.length > 0 && (
                            <ul className="mt-2 space-y-1 text-[13px] leading-5 text-taupe-dark">
                              {evidence.indicators.map((indicator) => (
                                <li key={indicator} className="ml-4 list-disc">
                                  {indicator}
                                </li>
                              ))}
                            </ul>
                          )}
                          {evidence.caregiver_quotes.length > 0 && (
                            <blockquote className="mt-2 border-l-2 border-peach pl-3 text-[13px] italic leading-5 text-taupe">
                              &ldquo;{evidence.caregiver_quotes[0]}&rdquo;
                            </blockquote>
                          )}
                          {evidence.notes && (
                            <p className="mt-2 text-xs leading-5 text-taupe-light">{evidence.notes}</p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {extraction && extraction.missing_information.length > 0 && (
                <div className="panel-peach p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-terra-deep">
                    <HelpCircle size={15} />
                    Still missing
                  </p>
                  <ul className="mt-2 space-y-1 text-[13px] leading-5 text-taupe-dark">
                    {extraction.missing_information.map((item) => (
                      <li key={item} className="ml-4 list-disc">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>

          {/* Anchored ground-truth labeler */}
          <div className="sticky bottom-4 z-10 mt-8">
            <TranscriptLabelForm
              transcriptId={transcript._id}
              initialLabels={
                transcript.clinicianLabels
                  ? {
                      ...transcript.clinicianLabels,
                      labeledAt: transcript.clinicianLabels.labeledAt
                        ? new Date(transcript.clinicianLabels.labeledAt).toISOString()
                        : undefined,
                    }
                  : null
              }
            />
          </div>
        </div>
      </main>
    </div>
  )
}
