import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import DashboardSidebar from "@/components/DashboardSidebar"
import { requireCurrentUser } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"
import type { IsaaAnswer } from "@/lib/isaa"
import type { Filter } from "mongodb"

export const dynamic = "force-dynamic"

type TranscriptDoc = {
  _id: string
  title?: string
  messages?: {
    role: "user" | "ai"
    content: string
    screening?: {
      score?: {
        recommendation?: string
        total_score?: number
        max_score?: number
      }
    } | null
  }[]
  researchView?: { title?: string; messages?: TranscriptDoc["messages"]; isaa?: IsaaRecord }
  clinicianLabels?: { labeledAt?: Date }
  updatedAt?: Date
  createdAt?: Date
  sessionType?: "chat" | "isaa_questionnaire"
  isaa?: IsaaRecord
}
type IsaaRecord = { answers?: Record<number, IsaaAnswer>; outcome?: { recommendation?: string } }

function formatDate(date?: Date) {
  if (!date) return "Unknown"
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date)
}

function latestScore(transcript: TranscriptDoc) {
  return [...(transcript.messages || [])].reverse().find((message) => message.screening?.score)?.screening?.score || null
}

function labelRecommendation(value?: string) {
  if (!value) return "Unscored"
  return value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())
}

function scoreBadgeClass(recommendation?: string) {
  if (recommendation === "prompt_referral") return "stamp stamp-danger"
  if (recommendation === "developmental_check") return "stamp stamp-terra"
  if (recommendation === "monitor_and_discuss") return "stamp stamp-terra"
  if (recommendation === "continue_observing") return "stamp"
  return "stamp"
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; type?: string }>
}) {
  const { user } = await requireCurrentUser()
  const { view, type } = await searchParams
  const showReviewed = view === "reviewed"
  const isResearcher = user.role === "researcher"

  const db = await getVaakyaDb()
  const notDeleted = { deletedAt: { $exists: false } }
  const typeFilter: Filter<TranscriptDoc> = type === "questionnaire" ? { sessionType: "isaa_questionnaire" } : type === "chat" ? { $or: [{ sessionType: "chat" }, { sessionType: { $exists: false } }] } : {}
  const viewFilter = showReviewed
    ? { ...notDeleted, "clinicianLabels.labeledAt": { $exists: true } }
    : notDeleted
  const filteredView = { ...viewFilter, ...typeFilter } as Filter<TranscriptDoc>
  const transcriptsCollection = db.collection<TranscriptDoc>("chat_transcripts")
  const [
    transcripts,
    totalTranscripts,
    labeledCount,
    activeShares,
    openResetRequests,
  ] = await Promise.all([
    transcriptsCollection
      .find(
        filteredView,
        isResearcher
          ? { projection: { _id: 1, researchView: 1, sessionType: 1, updatedAt: 1, createdAt: 1, "clinicianLabels.labeledAt": 1 } }
          : undefined,
      )
      .sort({ updatedAt: -1 })
      .limit(20)
      .toArray(),
    transcriptsCollection.countDocuments(notDeleted),
    transcriptsCollection.countDocuments({ ...notDeleted, "clinicianLabels.labeledAt": { $exists: true } }),
    db.collection("chat_shares").countDocuments({ revokedAt: null }),
    db.collection("password_reset_requests").countDocuments({ status: "open" }),
  ])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat text-ink-body lg:flex-row">
      <DashboardSidebar active={showReviewed ? "reviewed" : "queue"} userName={user.name} />

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-[min(100%,1280px)]">
          <div className="mb-8">
            <p className="eyebrow">{showReviewed ? "Reviewed sessions" : "Triage queue"}</p>
            <h1 className="mt-3 font-display text-[2rem] leading-tight sm:text-[2.4rem]">
              {showReviewed ? "Labeled records" : "Screening review queue"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-taupe">
              {showReviewed
                ? "Sessions that already carry clinician ground-truth labels."
                : "Review caregiver concerns, screening guidance, and shared records. Vaakya supports screening and does not provide a diagnosis."}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total sessions", value: totalTranscripts },
              { label: "Labeled records", value: labeledCount },
              { label: "Active shares", value: activeShares },
              { label: "Reset requests", value: openResetRequests },
            ].map((metric) => (
              <div key={metric.label} className="panel px-4 py-3.5 sm:px-5 sm:py-4">
                <p className="text-xs font-bold text-taupe">{metric.label}</p>
                <p className="mt-2 font-display text-3xl font-semibold text-espresso">{metric.value}</p>
              </div>
            ))}
          </div>

          <div className="panel mt-6 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-faint px-5 py-4">
              <h2 className="text-base font-extrabold text-espresso">
                {showReviewed ? "Reviewed sessions" : "Recent sessions"}
              </h2>
              <div className="flex flex-wrap gap-1 rounded-full bg-oat-deep p-1">
                <Link
                  href="/dashboard"
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    !showReviewed ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"
                  }`}
                >
                  Queue
                </Link>
                <Link href={`/dashboard?${new URLSearchParams({ ...(showReviewed ? { view: "reviewed" } : {}), type: "questionnaire" })}`} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${type === "questionnaire" ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"}`}>Questionnaires</Link>
                <Link href={`/dashboard?${new URLSearchParams({ ...(showReviewed ? { view: "reviewed" } : {}), type: "chat" })}`} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${type === "chat" ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"}`}>Chats</Link>
                <Link
                  href="/dashboard?view=reviewed"
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    showReviewed ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"
                  }`}
                >
                  Reviewed
                </Link>
              </div>
            </div>

            <div className="hidden grid-cols-[minmax(0,1fr)_130px_150px_100px] gap-3 border-b border-line-faint bg-oat px-5 py-2.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:grid xl:grid-cols-[minmax(0,1fr)_150px_170px_110px]">
              <span>Record</span>
              <span>Updated</span>
              <span>Screening guidance</span>
              <span>Status</span>
            </div>

            <div className="divide-y divide-[var(--line-faint)]">
              {transcripts.length === 0 ? (
                <div className="p-12 text-center text-sm text-taupe">
                  {showReviewed ? "No sessions have been labeled yet." : "No transcripts have been captured yet."}
                </div>
              ) : (
                transcripts.map((transcript, index) => {
                  const presentation = isResearcher ? transcript.researchView : transcript
                  const messages = presentation?.messages || []
                  const score = latestScore({ ...transcript, messages })
                  const questionnaireOutcome = isResearcher ? transcript.researchView?.isaa?.outcome : transcript.isaa?.outcome
                  const questionnaireResponseCount = Object.keys(isResearcher ? transcript.researchView?.isaa?.answers || {} : transcript.isaa?.answers || {}).length
                  const guidance = score?.recommendation || questionnaireOutcome?.recommendation
                  const userMessages = messages.filter((message) => message.role === "user").length
                  const reviewed = Boolean(transcript.clinicianLabels?.labeledAt)
                  const firstCaregiverMessage =
                    messages.find((message) => message.role === "user")?.content || "No caregiver message available."
                  const visibleTitle = presentation?.title || (isResearcher ? `Research record ${index + 1}` : "Untitled screening")
                  const visibleExcerpt = firstCaregiverMessage
                  return (
                    <Link
                      key={transcript._id}
                      href={`/dashboard/${encodeURIComponent(transcript._id)}`}
                      className="group grid gap-3 px-4 py-4 transition-colors hover:bg-peach-light/50 sm:px-5 lg:grid-cols-[minmax(0,1fr)_130px_150px_100px] lg:items-center xl:grid-cols-[minmax(0,1fr)_150px_170px_110px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold text-espresso">
                          {visibleTitle}
                          <ArrowUpRight size={13} className="ml-1.5 inline -translate-y-px text-taupe-light transition group-hover:text-terra" />
                        </p>
                        <p className="mt-1 line-clamp-1 text-sm leading-6 text-taupe">
                          {visibleExcerpt}
                        </p>
                      </div>
                      <div className="text-xs font-semibold leading-5 text-taupe">
                        <p>{formatDate(transcript.updatedAt || transcript.createdAt)}</p>
                        <p className="text-taupe-light">{transcript.sessionType === "isaa_questionnaire" ? `${questionnaireResponseCount} responses` : `${userMessages} caregiver turns`}</p>
                      </div>
                      <div>
                        <span className={scoreBadgeClass(guidance === "clinical_discussion" ? "developmental_check" : guidance === "prompt_attention" ? "prompt_referral" : guidance)}>
                          {guidance === "clinical_discussion" ? "Clinical discussion" : guidance === "prompt_attention" ? "Prompt clinical attention" : labelRecommendation(guidance)}
                        </span>
                        {score && (
                          <p className="mt-1 text-[11px] font-semibold text-taupe-light">
                            score {score.total_score}/{score.max_score}
                          </p>
                        )}
                      </div>
                      <span className={reviewed ? "stamp stamp-ok" : "stamp"}>
                        {reviewed ? "Reviewed" : "Pending"}
                      </span>
                    </Link>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
