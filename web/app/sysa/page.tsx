"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import {
  CheckCircle2,
  Key,
  LockKeyhole,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users as UsersIcon,
  X,
} from "lucide-react"
import Select from "@/components/Select"
import PasswordInput from "@/components/PasswordInput"

type SysaUser = {
  _id: string
  email: string
  name: string
  role: "clinician" | "researcher" | "admin"
  active: boolean
  createdAt: string
  lastLoginAt?: string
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
  const letters = parts.map((part) => part[0]?.toUpperCase() ?? "").join("")
  return letters || "?"
}

function roleBadgeClass(role: string) {
  if (role === "admin") return "bg-[#9f4f26]/10 text-[#9f4f26]"
  if (role === "researcher") return "bg-[#31567a]/10 text-[#31567a]"
  return "bg-brand/10 text-brand"
}

function formatDate(value?: string) {
  if (!value) return "Never"
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value))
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
  const [query, setQuery] = useState("")
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "clinician" })
  const [resetTarget, setResetTarget] = useState<SysaUser | null>(null)
  const [resetPassword, setResetPassword] = useState("")

  const loadData = async () => {
    const usersRes = await fetch("/api/sysa/users", { cache: "no-store" })
    if (usersRes.status === 401) {
      setAuthenticated(false)
      return
    }
    const usersData = await usersRes.json()
    const requestsRes = await fetch("/api/sysa/reset-requests", { cache: "no-store" })
    const requestsData = await requestsRes.json().catch(() => ({ requests: [] }))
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
    const res = await fetch("/api/sysa/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(data.error || "User could not be created.")
      return
    }
    setNewUser({ name: "", email: "", password: "", role: "clinician" })
    setMessage("User created.")
    await loadData()
  }

  const updateUser = async (id: string, body: Record<string, unknown>) => {
    setError("")
    setMessage("")
    const res = await fetch(`/api/sysa/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(data.error || "User could not be updated.")
      return
    }
    setMessage("password" in body ? "Password reset. The user has been emailed their new password." : "User updated.")
    await loadData()
  }

  const deleteUser = async (id: string) => {
    if (!confirm("Delete this user permanently?")) return
    await fetch(`/api/sysa/users/${id}`, { method: "DELETE" })
    setMessage("User deleted.")
    await loadData()
  }

  const resolveRequest = async (id: string, status: "resolved" | "dismissed") => {
    await fetch(`/api/sysa/reset-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    await loadData()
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
      admins: users.filter((user) => user.role === "admin").length,
      openRequests: requests.filter((request) => request.status === "open").length,
    }),
    [users, requests],
  )

  if (authenticated === null) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#101828] text-white">
        <RefreshCw className="animate-spin" />
      </main>
    )
  }

  if (!authenticated) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#101828] px-5 text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl sm:p-8">
          <div className="mb-6">
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/10">
              <ShieldCheck size={22} />
            </div>
            <h1 className="text-4xl text-white">Administrator sign in</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">Access the private administration console to manage clinical reviewer accounts.</p>
          </div>

          <form onSubmit={login} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-slate-500"
              required
            />
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="Password"
              required
              wrapperClassName="flex h-12 w-full items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-4"
              inputClassName="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              toggleClassName="shrink-0 text-slate-400 transition hover:text-white"
            />
            {error && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-100">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Signing in..." : "Sign in"}
              <LockKeyhole size={16} />
            </button>
          </form>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[100dvh] bg-[#f7f4ee] text-ink-body">
      <header className="border-b border-black/10 bg-[#fffdf8]/86 px-5 py-4 backdrop-blur sm:px-7">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#101828] text-sm font-black text-white">V</span>
            <div>
              <p className="font-display text-lg leading-none text-ink-strong">Vaakya</p>
              <p className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-brand">/sysa administration</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={loadData} className="btn-secondary h-10 px-4">
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-sm font-bold text-ink-body transition hover:border-red-200 hover:text-red-700"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-7">
        <div className="mb-7">
          <h1 className="text-4xl leading-tight">Account management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Create reviewer accounts, reset access, and manage active clinical users.</p>
        </div>

        {(message || error) && (
          <div className={`mb-5 rounded-2xl px-4 py-3 text-sm ${error ? "border border-red-200 bg-red-50 text-red-700" : "border border-emerald-700/15 bg-emerald-50 text-ink-body"}`}>
            {error || message}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total users", value: stats.total, icon: UsersIcon },
            { label: "Active", value: stats.active, icon: CheckCircle2 },
            { label: "Admins", value: stats.admins, icon: ShieldCheck },
            { label: "Open reset requests", value: stats.openRequests, icon: ShieldAlert },
          ].map((metric) => (
            <div key={metric.label} className="surface-quiet bg-[#fffdf8]/78 p-5">
              <metric.icon size={18} className="text-brand" />
              <p className="mt-4 text-3xl font-black text-ink-strong">{metric.value}</p>
              <p className="mt-1 text-sm text-ink-muted">{metric.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          <form onSubmit={createUser} className="surface h-fit p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-brand/10 text-brand">
                <Plus size={19} />
              </div>
              <div>
                <h2 className="font-sans text-base font-black text-ink-strong">Create user</h2>
                <p className="text-xs text-ink-muted">Temporary password can be changed later by admin reset.</p>
              </div>
            </div>
            <div className="space-y-3">
              <input
                value={newUser.name}
                onChange={(event) => setNewUser((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Full name"
                className="h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none"
                required
              />
              <input
                type="email"
                value={newUser.email}
                onChange={(event) => setNewUser((prev) => ({ ...prev, email: event.target.value }))}
                placeholder="Email"
                className="h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none"
                required
              />
              <PasswordInput
                value={newUser.password}
                onChange={(value) => setNewUser((prev) => ({ ...prev, password: value }))}
                placeholder="Temporary password"
                required
                wrapperClassName="flex h-11 w-full items-center gap-2 rounded-2xl border border-black/10 bg-white px-4"
              />
              <Select
                value={newUser.role}
                onChange={(role) => setNewUser((prev) => ({ ...prev, role: role as SysaUser["role"] }))}
                options={ROLE_OPTIONS}
              />
              <button type="submit" className="btn-primary w-full">Create account</button>
            </div>
          </form>

          <section className="space-y-5">
            <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#fffdf8] shadow-panel">
              <div className="flex flex-col gap-3 border-b border-black/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-sans text-base font-black text-ink-strong">Users ({filteredUsers.length})</h2>
                <label className="flex h-10 w-full items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 sm:w-64">
                  <Search size={14} className="text-ink-muted" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search users..."
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                  />
                </label>
              </div>

              <div className="hidden grid-cols-[minmax(0,1fr)_150px_110px_120px_84px] gap-3 border-b border-black/10 bg-black/[0.025] px-5 py-2.5 text-[11px] font-black uppercase tracking-wide text-ink-muted xl:grid">
                <span>User</span>
                <span>Role</span>
                <span>Status</span>
                <span>Last login</span>
                <span className="text-right">Actions</span>
              </div>

              <div className="divide-y divide-black/10">
                {filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-sm text-ink-muted">No users match your search.</div>
                ) : (
                  filteredUsers.map((user) => (
                    <div key={user._id} className="grid gap-3 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_150px_110px_120px_84px] xl:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-black ${roleBadgeClass(user.role)}`}>
                          {initials(user.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink-strong">{user.name}</p>
                          <p className="truncate text-sm text-ink-muted">{user.email}</p>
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
                        className={`inline-flex h-8 w-fit items-center gap-1.5 rounded-full px-3 text-xs font-black transition ${
                          user.active ? "bg-emerald-50 text-[var(--ok)]" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {user.active ? "Active" : "Inactive"}
                      </button>
                      <p className="text-sm text-ink-muted">{formatDate(user.lastLoginAt)}</p>
                      <div className="flex items-center gap-1.5 xl:justify-end">
                        <button
                          type="button"
                          title="Reset password"
                          onClick={() => setResetTarget(user)}
                          className="grid h-9 w-9 place-items-center rounded-xl border border-black/10 bg-white text-ink-muted transition hover:border-brand/30 hover:text-brand"
                        >
                          <Key size={15} />
                        </button>
                        <button
                          type="button"
                          title="Delete user"
                          onClick={() => deleteUser(user._id)}
                          className="grid h-9 w-9 place-items-center rounded-xl border border-black/10 bg-white text-ink-muted transition hover:border-red-200 hover:text-red-700"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#fffdf8] shadow-panel">
              <div className="border-b border-black/10 px-5 py-4">
                <h2 className="font-sans text-base font-black text-ink-strong">Password reset requests</h2>
              </div>
              <div className="divide-y divide-black/10">
                {requests.length === 0 ? (
                  <div className="p-5 text-sm text-ink-muted">No reset requests.</div>
                ) : (
                  requests.map((request) => (
                    <div key={request._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                          <Mail size={15} />
                        </span>
                        <div>
                          <p className="font-bold text-ink-strong">{request.email}</p>
                          <p
                            className={`mt-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-black uppercase tracking-wide ${
                              request.status === "open"
                                ? "bg-amber-50 text-[var(--warning)]"
                                : request.status === "resolved"
                                  ? "bg-emerald-50 text-[var(--ok)]"
                                  : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {request.status}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => resolveRequest(request._id, "resolved")} className="btn-secondary h-10">Resolved</button>
                        <button type="button" onClick={() => resolveRequest(request._id, "dismissed")} className="btn-secondary h-10">Dismiss</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      </section>

      {resetTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-black/60 px-5 backdrop-blur-sm"
          onClick={() => setResetTarget(null)}
        >
          <form
            onClick={(event) => event.stopPropagation()}
            onSubmit={submitReset}
            className="w-full max-w-sm rounded-3xl border border-black/10 bg-[#fffdf8] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-brand/10 text-brand">
                  <Key size={18} />
                </div>
                <h2 className="font-sans text-base font-black text-ink-strong">Reset password</h2>
              </div>
              <button type="button" onClick={() => setResetTarget(null)} className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-black/5">
                <X size={16} />
              </button>
            </div>
            <p className="text-sm leading-6 text-ink-muted">
              Setting a new password for <strong className="text-ink-strong">{resetTarget.name}</strong>. They will be emailed the new password automatically.
            </p>
            <PasswordInput
              value={resetPassword}
              onChange={setResetPassword}
              placeholder="New password (min 8 characters)"
              minLength={8}
              autoFocus
              required
              wrapperClassName="mt-4 flex h-11 w-full items-center gap-2 rounded-2xl border border-black/10 bg-white px-4"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary h-11 flex-1">Cancel</button>
              <button type="submit" className="btn-primary h-11 flex-1">Reset & notify</button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
