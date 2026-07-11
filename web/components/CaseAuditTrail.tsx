"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, ClipboardCheck, Download, Eye, History, Pencil, Share2, Trash2 } from "lucide-react"
import type { CaseAuditEvent } from "@/lib/case-audit"

const actionDetails = {
  viewed: { label: "Opened for review", icon: Eye },
  labeled: { label: "Clinical review added", icon: ClipboardCheck },
  edited: { label: "Details updated", icon: Pencil },
  exported: { label: "Record downloaded", icon: Download },
  shared: { label: "Shared with the care team", icon: Share2 },
  share_revoked: { label: "Sharing stopped", icon: Share2 },
  deleted: { label: "Record removed", icon: Trash2 },
} as const

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export default function CaseAuditTrail({ events }: { events: CaseAuditEvent[] }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="panel overflow-hidden" aria-labelledby="case-audit-title">
      <div className="flex items-start justify-between gap-3 border-b border-line-faint px-5 py-4">
        <div>
          <h2 id="case-audit-title" className="flex items-center gap-2 font-sans text-base font-extrabold text-espresso"><History size={16} className="text-terra" />Record activity</h2>
          <p className="mt-0.5 text-xs leading-5 text-taupe">A clear history of care-team activity for this record.</p>
        </div>
        <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className="flex items-center gap-2 rounded-el px-2 py-1 text-taupe transition hover:bg-oat hover:text-espresso"><span className="stamp">{events.length}</span>{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>
      </div>
      {expanded && (events.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-taupe">There is no activity to show yet.</p>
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
                {event.reason && !/^Opened the case review record\.?$/i.test(event.reason) && <p className="mt-1 text-sm leading-5 text-taupe-dark">{event.reason}</p>}
              </div>
            </li>
          })}
        </ol>
      ))}
    </section>
  )
}
