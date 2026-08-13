import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Bot, CalendarClock, ClipboardCheck, HelpCircle, MessageSquareText, User } from "lucide-react"
import BalancedReviewColumns from "@/components/BalancedReviewColumns"
import CaseAuditTrail from "@/components/CaseAuditTrail"
import DashboardSidebar from "@/components/DashboardSidebar"
import DownloadTranscriptButton from "@/components/DownloadTranscriptButton"
import QuestionnaireSeverityBadge from "@/components/QuestionnaireSeverityBadge"
import TranscriptLabelForm, { type ClinicianLabels } from "@/components/TranscriptLabelForm"
import { requireCurrentUser } from "@/lib/auth"
import { getCaseAuditEvents, recordCaseAudit, reviewerAuditActor } from "@/lib/case-audit"
import { logServerError } from "@/lib/logging"
import { getVaakyaDb } from "@/lib/mongodb"
import { quoteSupportsDomainEvidence, type ScreeningAnalysis, type ScreeningDomain } from "@/lib/screening"
import { recommendationLabel, scoreBreakdown } from "@/lib/transcript"
import {
  ISAA_DOMAINS,
  ISAA_QUESTIONS,
  ISAA_SEVERITY_GUIDANCE,
  isaaAnswerLabel,
  isaaRecommendationLabel,
  resolveIsaaSeverityLevel,
  type IsaaAnswer,
  type IsaaDomain,
  type IsaaOutcome,
} from "@/lib/isaa"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Transcript review",
  robots: { index: false, follow: false },
}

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
  researchView?: { title?: string; messages?: TranscriptMessage[]; isaa?: IsaaRecord }
  sessionType?: "chat" | "isaa_questionnaire"
  isaa?: IsaaRecord
}

type IsaaRecord = {
  intake?: { relationship?: string; name?: string; email?: string; phone?: string; ageYears?: number; gender?: string }
  answers?: Record<number, IsaaAnswer>
  outcome?: Partial<IsaaOutcome>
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

function hasMeaningfulText(value: string) {
  const normalized = value.trim().toLowerCase()
  return Boolean(normalized) && !normalized.includes("no information") && !normalized.includes("no relevant information")
}

export default async function TranscriptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireCurrentUser()
  const { id: rawId } = await params
  const id = decodeURIComponent(rawId)
  const db = await getVaakyaDb()
  const isResearcher = user.role === "researcher"
  const transcript = await db.collection<TranscriptDoc>("chat_transcripts").findOne(
    { _id: id, deletedAt: { $exists: false } },
    isResearcher
      ? { projection: { _id: 1, researchView: 1, sessionType: 1, updatedAt: 1, createdAt: 1, "clinicianLabels.labeledAt": 1 } }
      : undefined,
  )

  if (!transcript) notFound()

  const canLabel = user.role === "clinician" || user.role === "admin"
  try {
    await recordCaseAudit(db, {
      caseId: transcript._id,
      action: "viewed",
      actor: reviewerAuditActor(user),
      reason: "Opened the case review record.",
      metadata: { deidentifiedView: isResearcher },
    })
  } catch (error) {
    logServerError("case_audit_view_record_failed", error)
  }
  const auditEvents = canLabel ? await getCaseAuditEvents(db, transcript._id) : []

  const researchView = isResearcher ? transcript.researchView : null
  const messages = isResearcher ? researchView?.messages || [] : transcript.messages || []
  const latestScreening = [...messages].reverse().find((message) => message.screening)?.screening || null
  const score = latestScreening?.score || null
  const extraction = latestScreening?.extraction || null
  const triggeredRedFlags = extraction
    ? Object.entries(extraction.red_flags).filter(([, value]) => value)
    : []
  const downloadableTranscript = {
    title: isResearcher ? researchView?.title : transcript.title,
    createdAt: transcript.createdAt?.getTime(),
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
      screening: message.screening || null,
    })),
  }
  const caregiverTurns = messages.filter((message) => message.role === "user").length
  const reviewed = Boolean(transcript.clinicianLabels?.labeledAt)
  const visibleTitle = isResearcher ? researchView?.title || "Research record" : transcript.title || "Untitled screening"
  const visibleMessages = messages
  const isaa = isResearcher ? researchView?.isaa : transcript.isaa
  const questionnaireSeverity = resolveIsaaSeverityLevel(isaa?.outcome)
  const questionnaireGuidance = questionnaireSeverity ? ISAA_SEVERITY_GUIDANCE[questionnaireSeverity] : null
  const questionnaireItems = ISAA_QUESTIONS.filter((question) => isaa?.answers?.[question.id] !== undefined).map((question) => ({
    ...question,
    value: isaa?.answers?.[question.id] || 0,
    answer: isaaAnswerLabel(isaa?.answers?.[question.id]),
  }))

  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat text-ink-body lg:flex-row">
      <DashboardSidebar active="queue" userName={user.name} avatarColor={user.avatarColor} />

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-7 xl:px-8">
        <div className="mx-auto w-full max-w-[min(100%,1500px)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <Link href="/dashboard" className="btn-secondary h-10 rounded-full px-4">
              <ArrowLeft size={14} />
              Back to queue
            </Link>
            <DownloadTranscriptButton
              transcriptId={transcript._id}
              deidentified={isResearcher}
              transcript={{
                ...downloadableTranscript,
                title: visibleTitle,
                isaa,
                messages: visibleMessages.map((message) => ({
                  role: message.role,
                  content: message.content,
                  screening: message.screening || null,
                })),
              }}
            />
          </div>

          <div className="mb-5 rounded-card border border-line-faint bg-card px-5 py-5 shadow-card sm:px-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase text-terra">Screening record</p>
                <h1 className="mt-2 font-display text-[1.9rem] leading-tight sm:text-[2.35rem]">
                  {visibleTitle}
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-taupe">
                  {isResearcher
                    ? "Review this privacy-protected screening record and its review status."
                    : transcript.sessionType === "isaa_questionnaire" ? "Review the caregiver’s questionnaire responses, outcome, and clinician label in one place." : "Review the caregiver narrative, triage signals, and clinician label in one place."}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-3 xl:w-[520px] 2xl:w-[560px]">
                <div className="rounded-el border border-line-faint bg-oat px-4 py-3">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase text-taupe">
                    <CalendarClock size={13} />
                    Updated
                  </p>
                  <p className="mt-1 text-sm font-bold text-espresso">{formatDate(transcript.updatedAt)}</p>
                </div>
                <div className="rounded-el border border-line-faint bg-oat px-4 py-3">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase text-taupe">
                    <MessageSquareText size={13} />
                    {transcript.sessionType === "isaa_questionnaire" ? "Responses" : "Caregiver turns"}
                  </p>
                  <p className="mt-1 text-sm font-bold text-espresso">{transcript.sessionType === "isaa_questionnaire" ? questionnaireItems.length : caregiverTurns}</p>
                </div>
                <div className="rounded-el border border-line-faint bg-oat px-4 py-3">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase text-taupe">
                    <ClipboardCheck size={13} />
                    Review status
                  </p>
                  <p className="mt-1 text-sm font-bold text-espresso">{reviewed ? "Labeled" : "Needs label"}</p>
                </div>
              </div>
            </div>
          </div>

          <BalancedReviewColumns
            balanced={transcript.sessionType !== "isaa_questionnaire"}
            conversation={
            transcript.sessionType === "isaa_questionnaire" ? <section className="panel overflow-hidden" aria-label="Questionnaire responses">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line-faint px-5 py-4"><div><h2 className="font-sans text-base font-extrabold text-espresso">Questionnaire responses</h2><p className="mt-0.5 text-xs text-taupe">Responses are grouped by the area they describe.</p></div><span className="stamp">{questionnaireItems.length} responses</span></div>
              <div className="space-y-5 p-4 sm:p-6">
                {isaa?.intake && <div className="grid gap-3 sm:grid-cols-3">{[{ label: "Relationship", value: isaa.intake.relationship }, { label: "Child’s age", value: isaa.intake.ageYears ? `${isaa.intake.ageYears} years` : undefined }, { label: "Child’s gender", value: isaa.intake.gender?.replaceAll("_", " ") }].map((item) => <div key={item.label} className="rounded-el bg-oat p-3"><p className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">{item.label}</p><p className="mt-1 text-sm font-bold capitalize text-espresso">{item.value || "Not recorded"}</p></div>)}</div>}
                {canLabel && isaa?.intake && <section className="overflow-hidden rounded-el border border-line-faint"><div className="bg-oat px-4 py-3"><h3 className="text-sm font-extrabold text-espresso">Caregiver contact details</h3></div><dl className="divide-y divide-line-faint">{[{ label: "Name", value: isaa.intake.name }, { label: "Email", value: isaa.intake.email }, { label: "Phone", value: isaa.intake.phone }].map((item) => <div key={item.label} className="grid gap-1 bg-card px-4 py-3 sm:grid-cols-[110px_1fr] sm:items-center sm:gap-4"><dt className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">{item.label}</dt><dd className="break-words text-sm font-bold text-espresso">{item.value || "Not recorded"}</dd></div>)}</dl></section>}
                {(Object.keys(ISAA_DOMAINS) as IsaaDomain[]).map((domain) => { const entries = questionnaireItems.filter((item) => item.domain === domain); if (!entries.length) return null; return <section key={domain} className="overflow-hidden rounded-el border border-line-faint"><div className="bg-oat px-4 py-3"><h3 className="text-sm font-extrabold text-espresso">{ISAA_DOMAINS[domain]}</h3></div><div className="divide-y divide-line-faint">{entries.map((item) => <div key={item.id} className="flex items-start justify-between gap-4 px-4 py-3"><p className="text-sm leading-6 text-taupe-dark">{item.prompt}</p><span className="shrink-0 stamp">{item.answer}</span></div>)}</div></section> })}
              </div>
            </section> : <section
              className="panel flex h-full flex-col overflow-hidden"
              aria-label="Conversation transcript"
            >
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line-faint px-5 py-4">
                <div>
                  <h2 className="font-sans text-base font-extrabold text-espresso">Conversation</h2>
                  <p className="mt-0.5 text-xs text-taupe">Caregiver and assistant messages in order.</p>
                </div>
                <span className="stamp">{messages.length} messages</span>
              </div>
              <div data-review-conversation-body className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {visibleMessages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-taupe">This transcript has no messages.</p>
                ) : (
                  visibleMessages.map((message, index) => {
                    const isCaregiver = message.role === "user"
                    return (
                      <div key={message.id || index} className={`flex gap-3 ${isCaregiver ? "flex-row-reverse" : ""}`}>
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                            isCaregiver ? "bg-oat-deep text-taupe-dark" : "bg-peach text-terra-deep"
                          }`}
                        >
                          {isCaregiver ? <User size={15} /> : <Bot size={15} />}
                        </span>
                        <div
                          className={`max-w-[min(760px,88%)] rounded-el px-4 py-3 2xl:max-w-[min(880px,88%)] ${
                            isCaregiver
                              ? "rounded-tr-sm border border-line bg-card"
                              : "rounded-tl-sm border border-line-faint bg-peach-light"
                          }`}
                        >
                          <p className="text-[11px] font-bold uppercase text-taupe-light">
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
            }
            evidence={
            <section
              className="space-y-4"
              aria-label="Screening details"
            >
              {triggeredRedFlags.length > 0 && (
                <div className="rounded-card border border-crimson/30 bg-crimson-wash p-4">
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
                <div className="panel p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-taupe">Screening guidance</p>
                      <p className="mt-1 font-sans text-xl font-extrabold text-espresso">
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
                    <p className="mt-3 text-sm leading-6 text-taupe-dark">
                      {score.recommendation_reason}
                    </p>
                  )}
                  {latestScreening && (
                    <div className="mt-4 rounded-el bg-oat p-3">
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
                isaa?.outcome ? (
                  <div className="panel p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-taupe">Screening guidance</p>
                        <p className="mt-1 font-sans text-xl font-extrabold text-espresso">
                          {isaaRecommendationLabel(isaa.outcome.recommendation)}
                        </p>
                      </div>
                      <QuestionnaireSeverityBadge
                        level={questionnaireSeverity}
                        showPending
                      />
                    </div>
                    <p className="mt-3 text-sm leading-6 text-taupe-dark">{questionnaireGuidance?.summary || isaa.outcome.reason}</p>
                    <p className="mt-2 text-xs leading-5 text-taupe">This is a questionnaire concern level, not a clinician-assigned autism severity rating.</p>
                    {questionnaireGuidance && (
                      <div className="mt-4 rounded-el bg-oat p-3">
                        <p className="text-xs font-extrabold text-espresso">Guidance shown to the caregiver</p>
                        <dl className="mt-2 space-y-2 text-xs leading-5 text-taupe-dark">
                          <div><dt className="font-extrabold text-espresso">At home</dt><dd>{questionnaireGuidance.homeSupport}</dd></div>
                          <div><dt className="font-extrabold text-espresso">Professional follow-up</dt><dd>{questionnaireGuidance.professionalSupport}</dd></div>
                          <div><dt className="font-extrabold text-espresso">Repeating</dt><dd>{questionnaireGuidance.repeatGuidance}</dd></div>
                        </dl>
                      </div>
                    )}
                    <div className="mt-4 rounded-el bg-oat p-3"><p className="text-xs font-extrabold text-espresso">Areas considered</p><p className="mt-1 text-[11px] leading-4 text-taupe">The full responses are shown in the questionnaire panel.</p><div className="mt-3 flex flex-wrap gap-2">{(Object.keys(ISAA_DOMAINS) as IsaaDomain[]).map((domain) => { const count = questionnaireItems.filter((item) => item.domain === domain && item.value >= 3).length; return count ? <span key={domain} className="stamp">{ISAA_DOMAINS[domain]} · {count}</span> : null })}</div></div>
                  </div>
                ) : <div className="panel p-6 text-center text-sm text-taupe">Screening guidance is not available for this record yet.</div>
              )}

              {canLabel ? (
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
              ) : (
                <div className="panel p-4">
                  <p className="text-sm font-extrabold text-espresso">Clinician label</p>
                  <p className="mt-1 text-sm leading-6 text-taupe">
                    {transcript.clinicianLabels?.labeledAt
                      ? `Labeled on ${formatDate(new Date(transcript.clinicianLabels.labeledAt))}.`
                      : "Not yet labeled."}
                  </p>
                </div>
              )}

              {canLabel && <CaseAuditTrail events={auditEvents} />}

              {extraction && (
                <div className="panel overflow-hidden">
                  <div className="border-b border-line-faint px-5 py-4">
                    <h2 className="font-sans text-base font-extrabold text-espresso">Clinical domains</h2>
                    <p className="mt-0.5 text-xs text-taupe">
                      Extracted evidence with caregiver wording preserved.
                    </p>
                  </div>
                  <div className="divide-y divide-[var(--line-faint)]">
                    {(Object.keys(DOMAIN_LABELS) as ScreeningDomain[]).map((domain) => {
                      const evidence = extraction.domains[domain]
                      if (!evidence) return null
                      const indicators = evidence.indicators.filter(hasMeaningfulText)
                      const quotes = evidence.caregiver_quotes
                        .filter(hasMeaningfulText)
                        .filter((quote) => quoteSupportsDomainEvidence(quote, evidence))
                      const notes = evidence.notes && hasMeaningfulText(evidence.notes) ? evidence.notes : ""
                      return (
                        <div key={domain} className="px-5 py-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-extrabold text-espresso">{DOMAIN_LABELS[domain]}</p>
                            <span className={strengthBadge(evidence.strength)}>
                              {evidence.present ? evidence.strength : "none"}
                            </span>
                          </div>
                          {!evidence.present && indicators.length === 0 && quotes.length === 0 && !notes && (
                            <p className="mt-2 text-[13px] leading-5 text-taupe">No relevant evidence captured.</p>
                          )}
                          {indicators.length > 0 && (
                            <ul className="mt-2 space-y-1 text-[13px] leading-5 text-taupe-dark">
                              {indicators.map((indicator) => (
                                <li key={indicator} className="ml-4 list-disc">
                              {indicator}
                                </li>
                              ))}
                            </ul>
                          )}
                          {quotes.length > 0 && (
                            <blockquote className="mt-2 border-l-2 border-peach pl-3 text-[13px] italic leading-5 text-taupe">
                              &ldquo;{quotes[0]}&rdquo;
                            </blockquote>
                          )}
                          {notes && (
                            <p className="mt-2 text-xs leading-5 text-taupe-light">
                              {notes}
                            </p>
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
            }
          />

        </div>
      </main>
    </div>
  )
}
