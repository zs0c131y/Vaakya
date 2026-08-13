"use client"

import { useEffect, useState } from "react"
import { AlertCircle, LogOut, MonitorSmartphone } from "lucide-react"

export type SessionSummary = {
  id: string
  createdAt: string
  expiresAt: string
  userAgent?: string
  ip?: string
  location?: string
  current: boolean
}

function describeUserAgent(userAgent?: string) {
  if (!userAgent) return "Unknown device"
  const browser = /edg\//i.test(userAgent)
    ? "Edge"
    : /chrome\//i.test(userAgent)
      ? "Chrome"
      : /firefox\//i.test(userAgent)
        ? "Firefox"
        : /safari\//i.test(userAgent)
          ? "Safari"
          : "Browser"
  const os = /windows/i.test(userAgent)
    ? "Windows"
    : /mac os|macintosh/i.test(userAgent)
      ? "macOS"
      : /android/i.test(userAgent)
        ? "Android"
        : /iphone|ipad|ios/i.test(userAgent)
          ? "iOS"
          : /linux/i.test(userAgent)
            ? "Linux"
            : "an unknown OS"
  return `${browser} on ${os}`
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export default function SessionsPanel({ endpoint, label = "administrator" }: { endpoint: string; label?: string }) {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState("")
  const [endingId, setEndingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(endpoint, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setSessions(data.sessions || [])
      })
      .catch(() => {
        if (!cancelled) setError("Signed-in sessions could not be loaded.")
      })
    return () => {
      cancelled = true
    }
  }, [endpoint])

  const endSession = async (id?: string) => {
    setError("")
    setEndingId(id || "all")
    try {
      const url = id ? `${endpoint}?id=${encodeURIComponent(id)}` : endpoint
      const res = await fetch(url, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Session could not be ended.")
      setSessions(data.sessions || [])
    } catch (sessionError) {
      setError(sessionError instanceof Error ? sessionError.message : "Session could not be ended.")
    } finally {
      setEndingId(null)
    }
  }

  const otherSessions = (sessions || []).filter((session) => !session.current)

  return (
    <div className="rounded-el border border-line-faint bg-oat p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-extrabold text-espresso">Signed-in sessions</p>
          <p className="mt-1 text-xs leading-5 text-taupe">Devices currently signed in to this {label} account.</p>
        </div>
        {otherSessions.length > 1 && (
          <button
            type="button"
            onClick={() => endSession()}
            disabled={endingId !== null}
            className="btn-secondary shrink-0 disabled:opacity-60"
          >
            <LogOut size={15} />
            {endingId === "all" ? "Ending sessions..." : "End all other sessions"}
          </button>
        )}
      </div>
      <div className="mt-4 space-y-2">
        {sessions === null && <p className="text-xs text-taupe">Loading sessions…</p>}
        {sessions?.map((session) => (
          <div key={session.id} className="flex flex-col gap-2 rounded-el border border-line-faint bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <MonitorSmartphone size={16} className="mt-0.5 shrink-0 text-terra" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-espresso">
                  {describeUserAgent(session.userAgent)}
                  {session.current && <span className="ml-2 stamp stamp-terra">This device</span>}
                </p>
                <p className="mt-0.5 text-xs text-taupe">
                  Signed in {formatDate(session.createdAt)}
                  {session.location && ` · ${session.location}`}
                  {session.ip && ` · ${session.ip}`}
                </p>
              </div>
            </div>
            {!session.current && (
              <button
                type="button"
                onClick={() => endSession(session.id)}
                disabled={endingId !== null}
                className="btn-secondary shrink-0 self-start disabled:opacity-60 sm:self-auto"
              >
                <LogOut size={14} />
                {endingId === session.id ? "Ending..." : "End session"}
              </button>
            )}
          </div>
        ))}
      </div>
      {error && <p className="note-danger mt-3" role="alert"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
    </div>
  )
}
