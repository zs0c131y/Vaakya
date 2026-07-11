import { ClipboardCheck, Download, Eye, History, Pencil, Share2, Trash2 } from "lucide-react"
import type { CaseAuditEvent } from "@/lib/case-audit"

const actionDetails = {
  viewed: { label: "Record opened", icon: Eye },
  labeled: { label: "Clinical label added", icon: ClipboardCheck },
  edited: { label: "Record updated", icon: Pencil },
  exported: { label: "Transcript exported", icon: Download },
  shared: { label: "Share link created", icon: Share2 },
  share_revoked: { label: "Share link revoked", icon: Share2 },
  deleted: { label: "Record deleted", icon: Trash2 },
} as const

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export default function CaseAuditTrail({ events }: { events: CaseAuditEvent[] }) {
  return (
    <section className="panel overflow-hidden" aria-labelledby="case-audit-title">
      <div className="flex items-start justify-between gap-3 border-b border-line-faint px-5 py-4">
        <div>
          <h2 id="case-audit-title" className="flex items-center gap-2 font-sans text-base font-extrabold text-espresso"><History size={16} className="text-terra" />Case activity</h2>
          <p className="mt-0.5 text-xs leading-5 text-taupe">Access and material record actions are retained with a reason.</p>
        </div>
        <span className="stamp">{events.length}</span>
      </div>
      {events.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-taupe">No recorded activity yet.</p>
      ) : (
        <ol className="divide-y divide-line-faint">
          {events.map((event) => {
            const detail = actionDetails[event.action]
            const Icon = detail.icon
            return <li key={(event as { _id?: { toString(): string } })._id?.toString() || `${event.action}-${event.createdAt}`} className="flex gap-3 px-5 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-el bg-oat text-terra"><Icon size={16} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"><p className="text-sm font-bold text-espresso">{detail.label}</p><time className="text-xs text-taupe-light">{formatDate(event.createdAt)}</time></div>
                <p className="mt-0.5 text-xs font-semibold text-taupe">{event.actor.name} · {event.actor.role === "caregiver" ? "Caregiver" : event.actor.role}</p>
                <p className="mt-1 text-sm leading-5 text-taupe-dark">{event.reason}</p>
              </div>
            </li>
          })}
        </ol>
      )}
    </section>
  )
}
