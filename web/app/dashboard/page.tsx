import Link from "next/link"
import { Activity, FileText, MessageSquareText, ShieldCheck, Users } from "lucide-react"
import LogoutButton from "@/components/LogoutButton"
import { requireCurrentUser } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"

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
  updatedAt?: Date
  createdAt?: Date
}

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

export default async function DashboardPage() {
  const { user } = await requireCurrentUser()
  const db = await getVaakyaDb()
  const notDeleted = { deletedAt: { $exists: false } }
  const transcripts = await db
    .collection<TranscriptDoc>("chat_transcripts")
    .find(notDeleted)
    .sort({ updatedAt: -1 })
    .limit(12)
    .toArray()
  const totalTranscripts = await db.collection("chat_transcripts").countDocuments(notDeleted)
  const activeShares = await db.collection("chat_shares").countDocuments({ revokedAt: null })
  const openResetRequests = await db.collection("password_reset_requests").countDocuments({ status: "open" })
  const scoredCount = transcripts.filter((transcript) => latestScore(transcript)).length

  return (
    <main className="min-h-[100dvh] bg-[#f7f4ee] text-ink-body">
      <header className="border-b border-black/10 bg-[#fffdf8]/86 px-5 py-4 backdrop-blur sm:px-7">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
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

      <section className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-7">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-brand">Clinician dashboard</p>
            <h1 className="mt-2 text-4xl leading-tight">Screening review queue</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
              Review caregiver transcripts, structured scores, and shared cases. Vaakya is a screening support tool, not a diagnosis.
            </p>
          </div>
          <Link href="/explore" className="btn-primary">
            Start chat
            <MessageSquareText size={16} />
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          {[
            { label: "Transcripts", value: totalTranscripts, icon: FileText },
            { label: "Recent scored", value: scoredCount, icon: Activity },
            { label: "Active shares", value: activeShares, icon: ShieldCheck },
            { label: "Reset requests", value: openResetRequests, icon: Users },
          ].map((metric) => (
            <div key={metric.label} className="surface-quiet bg-[#fffdf8]/78 p-5">
              <metric.icon size={18} className="text-brand" />
              <p className="mt-4 text-3xl font-black text-ink-strong">{metric.value}</p>
              <p className="mt-1 text-sm text-ink-muted">{metric.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 overflow-hidden rounded-3xl border border-black/10 bg-[#fffdf8] shadow-panel">
          <div className="border-b border-black/10 px-5 py-4">
            <h2 className="font-sans text-base font-black text-ink-strong">Recent transcripts</h2>
          </div>
          <div className="divide-y divide-black/10">
            {transcripts.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-muted">No transcripts have been captured yet.</div>
            ) : (
              transcripts.map((transcript) => {
                const score = latestScore(transcript)
                const userMessages = (transcript.messages || []).filter((message) => message.role === "user").length
                return (
                  <Link
                    key={transcript._id}
                    href={`/dashboard/${encodeURIComponent(transcript._id)}`}
                    className="grid gap-4 px-5 py-4 transition hover:bg-brand/5 md:grid-cols-[minmax(0,1fr)_170px_150px] md:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink-strong">{transcript.title || "Untitled screening"}</p>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink-muted">
                        {(transcript.messages || []).find((message) => message.role === "user")?.content || "No caregiver message available."}
                      </p>
                    </div>
                    <div className="text-sm text-ink-muted">
                      <p>{userMessages} caregiver turns</p>
                      <p>{formatDate(transcript.updatedAt || transcript.createdAt)}</p>
                    </div>
                    <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 text-sm">
                      <p className="font-black text-brand">{labelRecommendation(score?.recommendation)}</p>
                      <p className="text-xs text-ink-muted">{score ? `${score.total_score}/${score.max_score}` : "Awaiting score"}</p>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

