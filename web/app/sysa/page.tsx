"use client"

import { FormEvent, useEffect, useState } from "react"
import { CheckCircle2, LockKeyhole, Plus, RefreshCw, ShieldCheck, Trash2, UserCog } from "lucide-react"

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

export default function SysaPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [users, setUsers] = useState<SysaUser[]>([])
  const [requests, setRequests] = useState<ResetRequest[]>([])
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "clinician" })
  const [passwordByUser, setPasswordByUser] = useState<Record<string, string>>({})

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
    setPasswordByUser((prev) => ({ ...prev, [id]: "" }))
    setMessage("User updated.")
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
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-slate-500"
              required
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
    <main className="min-h-[100dvh] bg-[#f7f4ee] px-5 py-8 text-ink-body sm:px-7">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-brand">Administration</p>
            <h1 className="mt-2 text-4xl">Account management</h1>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Create reviewer accounts, reset access, and manage active clinical users.</p>
          </div>
          <button type="button" onClick={loadData} className="btn-secondary">
            Refresh
            <RefreshCw size={15} />
          </button>
        </div>

        {(message || error) && (
          <div className={`mb-5 rounded-2xl px-4 py-3 text-sm ${error ? "border border-red-200 bg-red-50 text-red-700" : "border border-emerald-700/15 bg-emerald-50 text-ink-body"}`}>
            {error || message}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[390px_minmax(0,1fr)]">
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
              <input value={newUser.name} onChange={(event) => setNewUser((prev) => ({ ...prev, name: event.target.value }))} placeholder="Full name" className="h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none" required />
              <input type="email" value={newUser.email} onChange={(event) => setNewUser((prev) => ({ ...prev, email: event.target.value }))} placeholder="Email" className="h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none" required />
              <input type="password" value={newUser.password} onChange={(event) => setNewUser((prev) => ({ ...prev, password: event.target.value }))} placeholder="Temporary password" className="h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none" required />
              <select value={newUser.role} onChange={(event) => setNewUser((prev) => ({ ...prev, role: event.target.value }))} className="h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none">
                <option value="clinician">Clinician</option>
                <option value="researcher">Researcher</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" className="btn-primary w-full">Create account</button>
            </div>
          </form>

          <section className="space-y-5">
            <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#fffdf8] shadow-panel">
              <div className="border-b border-black/10 px-5 py-4">
                <h2 className="font-sans text-base font-black text-ink-strong">Users</h2>
              </div>
              <div className="divide-y divide-black/10">
                {users.map((user) => (
                  <div key={user._id} className="grid gap-3 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_130px_280px_92px] xl:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink-strong">{user.name}</p>
                      <p className="truncate text-sm text-ink-muted">{user.email}</p>
                    </div>
                    <select value={user.role} onChange={(event) => updateUser(user._id, { role: event.target.value })} className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm">
                      <option value="clinician">Clinician</option>
                      <option value="researcher">Researcher</option>
                      <option value="admin">Admin</option>
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={passwordByUser[user._id] || ""}
                        onChange={(event) => setPasswordByUser((prev) => ({ ...prev, [user._id]: event.target.value }))}
                        placeholder="New password"
                        className="h-10 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 text-sm outline-none"
                      />
                      <button type="button" onClick={() => updateUser(user._id, { password: passwordByUser[user._id] })} className="h-10 rounded-xl bg-[#101828] px-3 text-xs font-black text-white">
                        Reset
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => updateUser(user._id, { active: !user.active })} className={`grid h-10 w-10 place-items-center rounded-xl ${user.active ? "bg-emerald-50 text-[var(--ok)]" : "bg-slate-100 text-slate-500"}`}>
                        <CheckCircle2 size={16} />
                      </button>
                      <button type="button" onClick={() => deleteUser(user._id)} className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-red-700">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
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
                      <div>
                        <p className="font-bold text-ink-strong">{request.email}</p>
                        <p className="text-sm text-ink-muted">{request.status}</p>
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
      </div>
    </main>
  )
}
