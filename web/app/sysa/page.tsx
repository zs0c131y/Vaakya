"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Key,
  LockKeyhole,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
  UserRoundX,
  Users as UsersIcon,
  X,
} from "lucide-react"
import PasswordInput from "@/components/PasswordInput"
import Select from "@/components/Select"

type SysaUser = {
  _id: string
  email: string
  name: string
  role: "clinician" | "researcher" | "admin"
  active: boolean
  createdAt: string
  updatedAt?: string
  lastLoginAt?: string
  passwordChangeRecommended?: boolean
  passwordChangedAt?: string
  passwordChangeSkippedAt?: string
}

type ResetRequest = {
  _id: string
  email: string
  status: string
  createdAt: string
}

const ROLE_OPTIONS = [
  { value: "clinician", label: "Clinician" },
  { value: "researcher", label: "Researcher" },
  { value: "admin", label: "Admin" },
]

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"
}

function roleBadgeClass(role: string) {
  if (role === "admin") return "border-amber-200 bg-amber-50 text-amber-700"
  if (role === "researcher") return "border-blue-200 bg-blue-50 text-blue-700"
  return "border-emerald-200 bg-emerald-50 text-emerald-700"
}

function formatDate(value?: string) {
  if (!value) return "Never"
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value))
}

function formatDateTime(value?: string) {
  if (!value) return "Never"
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

function Skeleton() {
  return (
    <main className="min-h-[100dvh] bg-slate-50 px-5 py-8 text-ink-body">
      <div className="mx-auto max-w-7xl animate-pulse space-y-5">
        <div className="h-14 rounded-lg bg-slate-200" />
        <div className="grid gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-28 rounded-lg bg-white shadow-sm" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="h-80 rounded-lg bg-white shadow-sm" />
          <div className="h-96 rounded-lg bg-white shadow-sm" />
        </div>
      </div>
    </main>
  )
}

export default function SysaPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [users, setUsers] = useState<SysaUser[]>([])
  const [requests, setRequests] = useState<ResetRequest[]>([])
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [actionBusy, setActionBusy] = useState("")
  const [query, setQuery] = useState("")
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "clinician" })
  const [detailTarget, setDetailTarget] = useState<SysaUser | null>(null)
  const [resetTarget, setResetTarget] = useState<SysaUser | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SysaUser | null>(null)
  const [resetPassword, setResetPassword] = useState("")

  const loadData = async () => {
    const [usersRes, requestsRes] = await Promise.all([
      fetch("/api/sysa/users", { cache: "no-store" }),
      fetch("/api/sysa/reset-requests", { cache: "no-store" }),
    ])

    if (usersRes.status === 401 || requestsRes.status === 401) {
      setAuthenticated(false)
      return
    }

    if (!usersRes.ok) throw new Error("Accounts could not be loaded.")

    const usersData = await usersRes.json()
    const requestsData = requestsRes.ok ? await requestsRes.json().catch(() => ({ requests: [] })) : { requests: [] }
    setUsers(usersData.users || [])
    setRequests(requestsData.requests || [])
    setAuthenticated(true)
  }

  useEffect(() => {
    loadData().catch(() => setAuthenticated(false))
  }, [])

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/sysa/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Unable to sign in.")
      setAuthenticated(true)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.")
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    setUsers([])
    setRequests([])
    setEmail("")
    setPassword("")
    setAuthenticated(false)
  }

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    setActionBusy("create")
    try {
      const res = await fetch("/api/sysa/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Account could not be created.")
      if (data.user) setUsers((current) => [data.user as SysaUser, ...current])
      setNewUser({ name: "", email: "", password: "", role: "clinician" })
      setMessage(data.emailSent === false ? "Account created. Onboarding email could not be sent." : "Account created and onboarding email sent.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account could not be created.")
    } finally {
      setActionBusy("")
    }
  }

  const updateUser = async (id: string, body: Record<string, unknown>) => {
    setError("")
    setMessage("")
    setActionBusy(id)
    try {
      const res = await fetch(`/api/sysa/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Account could not be updated.")
      const updatedUser = data.user as SysaUser | undefined
      if (updatedUser) {
        setUsers((current) => current.map((user) => (user._id === updatedUser._id ? updatedUser : user)))
        setDetailTarget((current) => (current?._id === updatedUser._id ? updatedUser : current))
        setResetTarget((current) => (current?._id === updatedUser._id ? updatedUser : current))
        if ("password" in body) {
          setRequests((current) => current.filter((request) => request.email !== updatedUser.email))
        }
      }
      setMessage("password" in body ? "Password reset email sent." : "Account updated.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account could not be updated.")
    } finally {
      setActionBusy("")
    }
  }

  const deleteUser = async () => {
    if (!deleteTarget) return
    setActionBusy(deleteTarget._id)
    setError("")
    setMessage("")
    try {
      const res = await fetch(`/api/sysa/users/${deleteTarget._id}`, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Account could not be deleted.")
      setUsers((current) => current.filter((user) => user._id !== deleteTarget._id))
      setRequests((current) => current.filter((request) => request.email !== deleteTarget.email))
      setDetailTarget((current) => (current?._id === deleteTarget._id ? null : current))
      setResetTarget((current) => (current?._id === deleteTarget._id ? null : current))
      setMessage("Account deleted.")
      setDeleteTarget(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account could not be deleted.")
    } finally {
      setActionBusy("")
    }
  }

  const resolveRequest = async (id: string, status: "resolved" | "dismissed") => {
    setActionBusy(id)
    setError("")
    setMessage("")
    try {
      const res = await fetch(`/api/sysa/reset-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Request could not be updated.")
      setRequests((current) => current.filter((request) => request._id !== id))
      setMessage(status === "dismissed" ? "Request dismissed." : "Request marked resolved.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request could not be updated.")
    } finally {
      setActionBusy("")
    }
  }

  const submitReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!resetTarget || resetPassword.length < 8) return
    await updateUser(resetTarget._id, { password: resetPassword })
    setResetTarget(null)
    setResetPassword("")
  }

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (user) => user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q) || user.role.includes(q),
    )
  }, [users, query])

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((user) => user.active).length,
      inactive: users.filter((user) => !user.active).length,
      openRequests: requests.length,
    }),
    [users, requests],
  )

  if (authenticated === null) return <Skeleton />

  if (!authenticated) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-slate-950 px-5 text-white">
        <div className="w-full max-w-[440px] rounded-lg border border-white/10 bg-white/[0.06] p-7 shadow-2xl">
          <div className="mb-7">
            <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-white/10">
              <ShieldCheck size={21} />
            </div>
            <h1 className="font-sans text-3xl font-black tracking-tight text-white">Administrator sign in</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">Manage reviewer accounts and password support requests.</p>
          </div>

          <form onSubmit={login} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              className="h-12 w-full rounded-lg border border-white/10 bg-white/10 px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-teal-300"
              autoComplete="email"
              required
            />
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="Password"
              required
              wrapperClassName="flex h-12 w-full items-center gap-2 rounded-lg border border-white/10 bg-white/10 px-4 transition focus-within:border-teal-300"
              inputClassName="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              toggleClassName="shrink-0 text-slate-400 transition hover:text-white"
            />
            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-500/15 px-4 py-3 text-sm text-red-100">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </p>
            )}
            <button type="submit" disabled={loading} className="btn-primary h-12 w-full rounded-lg">
              {loading ? "Signing in..." : "Sign in"}
              <LockKeyhole size={16} />
            </button>
          </form>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[100dvh] bg-slate-50 text-ink-body">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-5 py-3 backdrop-blur sm:px-7">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-950 text-sm font-black text-white">V</span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg leading-none text-ink-strong">Vaakya</p>
              <p className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-slate-500">Administration</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => loadData().catch(() => setError("Data could not be refreshed."))} className="btn-secondary h-10 rounded-lg px-3 sm:px-4">
              <RefreshCw size={14} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-ink-body transition hover:border-red-200 hover:text-red-700 sm:px-4"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-7">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-brand">Account operations</p>
            <h1 className="mt-2 font-sans text-3xl font-black tracking-tight text-ink-strong sm:text-4xl">Manage access</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Create reviewer accounts, manage access, and review password support requests.</p>
          </div>
          <label className="flex h-11 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 shadow-sm lg:w-80">
            <Search size={15} className="text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search accounts"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>

        {(message || error) && (
          <div
            className={`mb-5 flex items-start gap-2 rounded-lg px-4 py-3 text-sm ${
              error ? "border border-red-200 bg-red-50 text-red-700" : "border border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {error ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0" />}
            {error || message}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total accounts", value: stats.total, icon: UsersIcon },
            { label: "Active", value: stats.active, icon: UserRoundCheck },
            { label: "Inactive", value: stats.inactive, icon: UserRoundX },
            { label: "Open requests", value: stats.openRequests, icon: Mail },
          ].map((metric) => (
            <div key={metric.label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-slate-500">{metric.label}</p>
                <metric.icon size={17} className="text-brand" />
              </div>
              <p className="mt-3 font-sans text-3xl font-black tracking-tight text-ink-strong">{metric.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <form onSubmit={createUser} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand/10 text-brand">
                  <Plus size={19} />
                </div>
                <div>
                  <h2 className="font-sans text-base font-black text-ink-strong">Create account</h2>
                  <p className="text-xs text-ink-muted">Create access and send an onboarding email.</p>
                </div>
              </div>
              <div className="space-y-3">
                <input
                  value={newUser.name}
                  onChange={(event) => setNewUser((prev) => ({ ...prev, name: event.target.value }))}
                  placeholder="Full name"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm outline-none transition focus:border-brand"
                  required
                />
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(event) => setNewUser((prev) => ({ ...prev, email: event.target.value }))}
                  placeholder="Email address"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm outline-none transition focus:border-brand"
                  autoComplete="email"
                  required
                />
                <PasswordInput
                  value={newUser.password}
                  onChange={(value) => setNewUser((prev) => ({ ...prev, password: value }))}
                  placeholder="Temporary password"
                  minLength={8}
                  required
                  wrapperClassName="flex h-11 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 transition focus-within:border-brand"
                />
                <Select
                  value={newUser.role}
                  onChange={(role) => setNewUser((prev) => ({ ...prev, role }))}
                  options={ROLE_OPTIONS}
                />
                <button type="submit" disabled={actionBusy === "create"} className="btn-primary h-11 w-full rounded-lg">
                  {actionBusy === "create" ? "Creating..." : "Create account"}
                </button>
              </div>
            </form>

            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="font-sans text-base font-black text-ink-strong">Password requests</h2>
                <p className="mt-1 text-xs text-ink-muted">Open account recovery requests.</p>
              </div>
              <div className="divide-y divide-slate-100">
                {requests.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <div className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                      <CheckCircle2 size={18} />
                    </div>
                    <p className="mt-3 text-sm font-bold text-ink-strong">No open requests</p>
                  <p className="mt-1 text-xs leading-5 text-ink-muted">No account recovery requests are open.</p>
                  </div>
                ) : (
                  requests.map((request) => (
                    <div key={request._id} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                          <Mail size={15} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="break-all text-sm font-bold text-ink-strong">{request.email}</p>
                          <p className="mt-1 text-xs text-ink-muted">{formatDate(request.createdAt)}</p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => resolveRequest(request._id, "resolved")}
                          disabled={actionBusy === request._id}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-black transition hover:border-brand/30 hover:text-brand disabled:opacity-50"
                        >
                          Resolved
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveRequest(request._id, "dismissed")}
                          disabled={actionBusy === request._id}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-black transition hover:border-red-200 hover:text-red-700 disabled:opacity-50"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </aside>

          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-sans text-base font-black text-ink-strong">Reviewer accounts</h2>
                <p className="mt-1 text-xs text-ink-muted">{filteredUsers.length} accounts shown</p>
              </div>
            </div>

            <div className="hidden grid-cols-[minmax(0,1.35fr)_160px_110px_130px_150px] gap-3 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-[11px] font-black uppercase tracking-wide text-slate-500 xl:grid">
              <span>Account</span>
              <span>Role</span>
              <span>Status</span>
              <span>Last login</span>
              <span className="text-right">Actions</span>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <div className="px-5 py-14 text-center">
                  <div className="mx-auto grid h-11 w-11 place-items-center rounded-lg bg-slate-100 text-slate-500">
                    <Search size={18} />
                  </div>
                  <p className="mt-3 text-sm font-bold text-ink-strong">No matching accounts</p>
                  <p className="mt-1 text-xs leading-5 text-ink-muted">No accounts match the current search filters.</p>
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <div key={user._id} className="grid gap-3 px-5 py-4 xl:grid-cols-[minmax(0,1.35fr)_160px_110px_130px_150px] xl:items-center">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border text-sm font-black ${roleBadgeClass(user.role)}`}>
                        {initials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink-strong">{user.name}</p>
                        <p className="break-all text-sm text-ink-muted">{user.email}</p>
                      </div>
                    </div>
                    <Select
                      size="sm"
                      value={user.role}
                      onChange={(role) => updateUser(user._id, { role })}
                      options={ROLE_OPTIONS}
                    />
                    <button
                      type="button"
                      onClick={() => updateUser(user._id, { active: !user.active })}
                      disabled={actionBusy === user._id}
                      className={`inline-flex h-8 w-fit items-center gap-1.5 rounded-lg px-2.5 text-xs font-black transition disabled:opacity-50 ${
                        user.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {user.active ? "Active" : "Inactive"}
                    </button>
                    <p className="text-sm text-ink-muted">{formatDate(user.lastLoginAt)}</p>
                    <div className="flex items-center gap-1.5 xl:justify-end">
                      <button
                        type="button"
                        title="View account details"
                        onClick={() => setDetailTarget(user)}
                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-ink-muted transition hover:border-brand/30 hover:text-brand"
                      >
                        <Info size={15} />
                      </button>
                      <button
                        type="button"
                        title="Reset password"
                        onClick={() => setResetTarget(user)}
                        disabled={actionBusy === user._id}
                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-ink-muted transition hover:border-brand/30 hover:text-brand disabled:opacity-50"
                      >
                        <Key size={15} />
                      </button>
                      <button
                        type="button"
                        title="Delete account"
                        onClick={() => setDeleteTarget(user)}
                        disabled={actionBusy === user._id}
                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-ink-muted transition hover:border-red-200 hover:text-red-700 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </section>

      {detailTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-slate-950/55 px-5 backdrop-blur-sm"
          onClick={() => setDetailTarget(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-details-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl"
          >
            <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border text-sm font-black ${roleBadgeClass(detailTarget.role)}`}>
                    {initials(detailTarget.name)}
                  </span>
                  <div className="min-w-0">
                    <h2 id="account-details-title" className="truncate font-sans text-lg font-black text-ink-strong">
                      Account details
                    </h2>
                    <p className="mt-1 break-all text-sm text-ink-muted">{detailTarget.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition hover:bg-slate-100"
                  aria-label="Close account details"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="max-h-[70dvh] overflow-y-auto px-6 py-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { label: "Full name", value: detailTarget.name },
                  { label: "Email", value: detailTarget.email },
                  { label: "Role", value: ROLE_OPTIONS.find((role) => role.value === detailTarget.role)?.label || detailTarget.role },
                  { label: "Status", value: detailTarget.active ? "Active" : "Inactive" },
                  { label: "Created", value: formatDateTime(detailTarget.createdAt) },
                  { label: "Updated", value: formatDateTime(detailTarget.updatedAt) },
                  { label: "Last sign in", value: formatDateTime(detailTarget.lastLoginAt) },
                  { label: "Password change prompt", value: detailTarget.passwordChangeRecommended ? "Pending" : "Not active" },
                  { label: "Password changed", value: formatDateTime(detailTarget.passwordChangedAt) },
                  { label: "Prompt skipped", value: formatDateTime(detailTarget.passwordChangeSkippedAt) },
                  { label: "Account reference", value: detailTarget._id },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                    <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">{item.label}</p>
                    <p className="mt-1 break-words text-sm font-bold text-ink-strong">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 px-6 py-4">
              <button type="button" onClick={() => setDetailTarget(null)} className="btn-secondary h-10 rounded-lg">
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-slate-950/55 px-5 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-description"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-lg border border-red-100 bg-white shadow-2xl"
          >
            <div className="border-b border-red-100 bg-red-50 px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-red-100 text-red-700">
                    <AlertTriangle size={19} />
                  </div>
                  <div>
                    <h2 id="delete-account-title" className="font-sans text-lg font-black text-red-950">
                      Delete account
                    </h2>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-red-700">Permanent action</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-red-700 transition hover:bg-red-100"
                  aria-label="Close dialog"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="px-6 py-5">
              <p id="delete-account-description" className="text-sm leading-6 text-ink-muted">
                This will permanently remove access for <strong className="text-ink-strong">{deleteTarget.name}</strong>. This action cannot be undone.
              </p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="truncate text-sm font-bold text-ink-strong">{deleteTarget.name}</p>
                <p className="break-all text-sm text-ink-muted">{deleteTarget.email}</p>
              </div>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setDeleteTarget(null)} className="btn-secondary h-11 rounded-lg sm:min-w-28">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteUser}
                  disabled={actionBusy === deleteTarget._id}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-red-700 px-5 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-50 sm:min-w-32"
                >
                  {actionBusy === deleteTarget._id ? "Deleting..." : "Delete account"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {resetTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-slate-950/55 px-5 backdrop-blur-sm"
          onClick={() => setResetTarget(null)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-password-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={submitReset}
            className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand/10 text-brand">
                  <Key size={18} />
                </div>
                <h2 id="reset-password-title" className="font-sans text-base font-black text-ink-strong">
                  Reset password
                </h2>
              </div>
              <button type="button" onClick={() => setResetTarget(null)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted hover:bg-slate-100">
                <X size={16} />
              </button>
            </div>
            <p className="text-sm leading-6 text-ink-muted">
              Set a new temporary password for <strong className="text-ink-strong">{resetTarget.name}</strong>. They will receive an email notification.
            </p>
            <PasswordInput
              value={resetPassword}
              onChange={setResetPassword}
              placeholder="New password"
              minLength={8}
              autoFocus
              required
              wrapperClassName="mt-4 flex h-11 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 transition focus-within:border-brand"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary h-11 flex-1 rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={actionBusy === resetTarget._id} className="btn-primary h-11 flex-1 rounded-lg">
                {actionBusy === resetTarget._id ? "Sending..." : "Reset"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
