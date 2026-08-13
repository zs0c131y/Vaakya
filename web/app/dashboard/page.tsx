import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react"
import DashboardSidebar from "@/components/DashboardSidebar"
import QuestionnaireSeverityBadge from "@/components/QuestionnaireSeverityBadge"
import { requireCurrentUser } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"
import { resolveIsaaSeverityLevel, type IsaaAnswer, type IsaaOutcome } from "@/lib/isaa"

export const metadata: Metadata = {
  title: "Review workspace",
  robots: { index: false, follow: false },
}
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
type IsaaRecord = { answers?: Record<number, IsaaAnswer>; outcome?: Partial<IsaaOutcome> }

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

const PAGE_SIZE = 20

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; type?: string; q?: string; page?: string }>
}) {
  const { user } = await requireCurrentUser()
  const { view, type, q, page } = await searchParams
  const showReviewed = view === "reviewed"
  const isResearcher = user.role === "researcher"
  const searchQuery = q?.trim().slice(0, 100) || ""
  const requestedPage = Number.parseInt(page || "1", 10)
  const pageNumber = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1

  const db = await getVaakyaDb()
  const notDeleted = { deletedAt: { $exists: false } }
  const typeFilter: Filter<TranscriptDoc> | null = type === "questionnaire" ? { sessionType: "isaa_questionnaire" } : type === "chat" ? { $or: [{ sessionType: "chat" }, { sessionType: { $exists: false } }] } : null
  const viewFilter: Filter<TranscriptDoc> = showReviewed
    ? { ...notDeleted, "clinicianLabels.labeledAt": { $exists: true } }
    : { ...notDeleted, "clinicianLabels.labeledAt": { $exists: false } }
  const searchFilter: Filter<TranscriptDoc> | null = searchQuery
    ? {
        $or: isResearcher
          ? [
              { "researchView.title": { $regex: escapeRegex(searchQuery), $options: "i" } },
              { "researchView.messages.content": { $regex: escapeRegex(searchQuery), $options: "i" } },
            ]
          : [
              { title: { $regex: escapeRegex(searchQuery), $options: "i" } },
              { "messages.content": { $regex: escapeRegex(searchQuery), $options: "i" } },
            ],
      }
    : null
  const filteredView: Filter<TranscriptDoc> = {
    $and: [viewFilter, ...(typeFilter ? [typeFilter] : []), ...(searchFilter ? [searchFilter] : [])],
  }
  const transcriptsCollection = db.collection<TranscriptDoc>("chat_transcripts")
  const [
    transcripts,
    filteredCount,
    totalTranscripts,
    labeledCount,
    activeShares,
  ] = await Promise.all([
    transcriptsCollection
      .find(
        filteredView,
        isResearcher
          ? { projection: { _id: 1, researchView: 1, sessionType: 1, updatedAt: 1, createdAt: 1, "clinicianLabels.labeledAt": 1 } }
          : undefined,
      )
      .sort({ updatedAt: -1 })
      .skip((pageNumber - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .toArray(),
    transcriptsCollection.countDocuments(filteredView),
    transcriptsCollection.countDocuments(notDeleted),
    transcriptsCollection.countDocuments({ ...notDeleted, "clinicianLabels.labeledAt": { $exists: true } }),
    db.collection("chat_shares").countDocuments({ revokedAt: null }),
  ])
  const pageCount = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE))
  const safePage = Math.min(pageNumber, pageCount)
  const filterParams = { ...(showReviewed ? { view: "reviewed" } : {}), ...(type ? { type } : {}), ...(searchQuery ? { q: searchQuery } : {}) }
  const pageHref = (nextPage: number) => `/dashboard?${new URLSearchParams({ ...filterParams, page: String(nextPage) })}`
  const filterHref = (nextView?: string, nextType?: string) => {
    const params = new URLSearchParams({
      ...(nextView ? { view: nextView } : {}),
      ...(nextType ? { type: nextType } : {}),
      ...(searchQuery ? { q: searchQuery } : {}),
    })
    return params.size ? `/dashboard?${params}` : "/dashboard"
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat text-ink-body lg:flex-row">
      <DashboardSidebar active={showReviewed ? "reviewed" : "queue"} userName={user.name} avatarColor={user.avatarColor} />

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-[min(100%,1280px)]">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">{showReviewed ? "Review complete" : "Clinical workspace"}</p>
              <h1 className="mt-3 font-display text-[2rem] leading-tight sm:text-[2.55rem]">
                {showReviewed ? "Reviewed screening sessions" : "Screening review queue"}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-taupe">
                {showReviewed
                  ? "Screening sessions with a completed clinician-reviewed label."
                  : "Prioritize caregiver concerns, review screening guidance, and record a clinical disposition."}
              </p>
            </div>
            <Link href="/explore" className="btn-primary w-full shrink-0 sm:w-auto">
              <Plus size={16} />
              New screening
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Pending review", value: Math.max(0, totalTranscripts - labeledCount) },
              { label: "Review complete", value: labeledCount },
              { label: "Active shares", value: activeShares },
              { label: "Total sessions", value: totalTranscripts },
            ].map((metric) => (
              <div key={metric.label} className="panel relative overflow-hidden px-4 py-4 sm:px-5 sm:py-5">
                <span aria-hidden className="absolute inset-y-4 left-0 w-0.5 rounded-r-full bg-terra/70" />
                <p className="text-xs font-extrabold text-taupe">{metric.label}</p>
                <p className="mt-2 font-display text-3xl font-semibold text-espresso">{metric.value.toLocaleString("en-IN")}</p>
              </div>
            ))}
          </div>

          <div className="panel mt-6 overflow-hidden">
            <div className="border-b border-line-faint px-4 py-4 sm:px-5 sm:py-5">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-espresso">
                    {showReviewed ? "Reviewed sessions" : "Pending review"}
                  </h2>
                  <p className="mt-1 text-xs text-taupe">
                    {filteredCount.toLocaleString("en-IN")} {filteredCount === 1 ? "session" : "sessions"} match the current view
                  </p>
                </div>
                <form action="/dashboard" method="get" className="flex w-full gap-2 xl:max-w-md" role="search">
                  {showReviewed && <input type="hidden" name="view" value="reviewed" />}
                  {type && <input type="hidden" name="type" value={type} />}
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">Search screening sessions</span>
                    <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-taupe" />
                    <input
                      name="q"
                      defaultValue={searchQuery}
                      placeholder="Search sessions"
                      className="h-11 w-full rounded-el border border-line bg-card pl-10 pr-4 text-sm text-espresso outline-none transition placeholder:text-taupe focus:border-sage focus:ring-4 focus:ring-sage/10"
                    />
                  </label>
                  <button type="submit" className="btn-secondary h-11 px-4">Search</button>
                </form>
              </div>

              <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-oat-deep p-1" aria-label="Review status">
                  <Link href={filterHref(undefined, type)} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition ${!showReviewed ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"}`}>Pending review</Link>
                  <Link href={filterHref("reviewed", type)} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition ${showReviewed ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"}`}>Review complete</Link>
                </div>
                <div className="flex max-w-full gap-1 overflow-x-auto" aria-label="Session type">
                  {[
                    { value: undefined, label: "All sessions" },
                    { value: "questionnaire", label: "Questionnaires" },
                    { value: "chat", label: "Conversations" },
                  ].map((item) => (
                    <Link key={item.label} href={filterHref(showReviewed ? "reviewed" : undefined, item.value)} className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-extrabold transition ${type === item.value ? "border-terra/25 bg-peach-light text-terra-deep" : "border-line-faint bg-card text-taupe hover:border-line hover:text-espresso"}`}>
                      {item.label}
                    </Link>
                  ))}
                </div>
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
                <div className="px-6 py-14 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-oat text-taupe"><Search size={19} /></span>
                  <h3 className="mt-4 font-sans text-base font-extrabold text-espresso">
                    {searchQuery ? "No matching sessions" : showReviewed ? "No completed reviews yet" : "The review queue is clear"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-taupe">
                    {searchQuery
                      ? `No screening sessions match “${searchQuery}”. Try a broader search.`
                      : showReviewed
                        ? "Sessions will appear here after a clinician completes a review."
                        : "New screening sessions that need review will appear here."}
                  </p>
                  {searchQuery && <Link href={filterHref(showReviewed ? "reviewed" : undefined, type)} className="btn-secondary mt-5">Clear search</Link>}
                </div>
              ) : (
                transcripts.map((transcript, index) => {
                  const presentation = isResearcher ? transcript.researchView : transcript
                  const messages = presentation?.messages || []
                  const score = latestScore({ ...transcript, messages })
                  const questionnaireOutcome = isResearcher ? transcript.researchView?.isaa?.outcome : transcript.isaa?.outcome
                  const questionnaireSeverity = resolveIsaaSeverityLevel(questionnaireOutcome)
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
                        {transcript.sessionType === "isaa_questionnaire" && (
                          <div className="mt-1.5">
                            <QuestionnaireSeverityBadge
                              level={questionnaireSeverity}
                              showPending={Boolean(questionnaireOutcome)}
                            />
                          </div>
                        )}
                        {score && (
                          <p className="mt-1 text-[11px] font-semibold text-taupe-light">
                            score {score.total_score}/{score.max_score}
                          </p>
                        )}
                      </div>
                      <span className={reviewed ? "stamp stamp-ok" : "stamp"}>
                        {reviewed ? "Review complete" : "Pending review"}
                      </span>
                    </Link>
                  )
                })
              )}
            </div>
            {filteredCount > 0 && (
              <div className="flex flex-col gap-3 border-t border-line-faint bg-oat/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs font-semibold text-taupe">
                  Showing {Math.min((safePage - 1) * PAGE_SIZE + 1, filteredCount).toLocaleString("en-IN")}–{Math.min(safePage * PAGE_SIZE, filteredCount).toLocaleString("en-IN")} of {filteredCount.toLocaleString("en-IN")}
                </p>
                <div className="flex items-center gap-2">
                  {safePage > 1 ? (
                    <Link href={pageHref(safePage - 1)} className="btn-secondary h-9 px-3 text-xs"><ChevronLeft size={14} />Previous</Link>
                  ) : (
                    <span className="btn-secondary h-9 cursor-not-allowed px-3 text-xs opacity-45"><ChevronLeft size={14} />Previous</span>
                  )}
                  <span className="px-2 text-xs font-extrabold text-espresso">Page {safePage} of {pageCount}</span>
                  {safePage < pageCount ? (
                    <Link href={pageHref(safePage + 1)} className="btn-secondary h-9 px-3 text-xs">Next<ChevronRight size={14} /></Link>
                  ) : (
                    <span className="btn-secondary h-9 cursor-not-allowed px-3 text-xs opacity-45">Next<ChevronRight size={14} /></span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
