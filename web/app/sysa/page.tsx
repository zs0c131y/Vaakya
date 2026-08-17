"use client"

import Link from "next/link"
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Inbox,
  Info,
  Key,
  LogOut,
  LockKeyhole,
  Mail,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Upload,
  UserRoundCheck,
  UserRoundX,
  Users,
  X,
} from "lucide-react"
import PasswordInput from "@/components/PasswordInput"
import QuestionnaireSeverityBadge from "@/components/QuestionnaireSeverityBadge"
import Select from "@/components/Select"
import BrandMark from "@/components/BrandMark"
import SystemAdminSettingsForm from "@/components/SystemAdminSettingsForm"
import { avatarColorStyle } from "@/lib/avatar-colors"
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
import {
  Sidebar,
  SidebarDivider,
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarToggle,
  useSidebarCollapse,
} from "@/components/sidebar"

type SysaUser = {
  _id: string
  email: string
  name: string
  phone?: string
  role: "clinician" | "admin"
  active: boolean
  canLabel?: boolean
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

type AdminView = "accounts" | "requests" | "chats" | "settings"
type ChatFilter = "all" | "questionnaire" | "chat"

type SysaChat = {
  _id: string
  ownerClientId?: string
  chatId?: string
  title?: string
  messageCount?: number
  messages?: { id?: string; role?: "user" | "ai"; content?: string }[]
  createdAt?: string
  updatedAt?: string
  insertedAt?: string
  deletedAt?: string
  sessionType?: "chat" | "isaa_questionnaire"
  isaa?: { answers?: Record<number, IsaaAnswer>; outcome?: Partial<IsaaOutcome> }
  clinicianLabels?: { labeledAt?: string } | null
}

type SysaAccount = {
  name: string
  email: string
  phone?: string
  avatarColor?: string
}

const ROLE_OPTIONS = [
  { value: "clinician", label: "Clinician" },
  { value: "admin", label: "Admin" },
]

const CONSOLE_NAV_ITEMS = [
  { key: "accounts", label: "Accounts", icon: Users },
  { key: "requests", label: "Requests", icon: Inbox },
  { key: "chats", label: "Chats", icon: MessageSquareText },
]

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"
}

function roleAvatarClass(role: string) {
  if (role === "admin") return "bg-peach text-terra-deep"
  return "bg-oat-deep text-taupe-dark"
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

function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (character === "," && !quoted) {
      row.push(field.trim())
      field = ""
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1
      row.push(field.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []
      field = ""
    } else {
      field += character
    }
  }

  row.push(field.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

function QuestionnaireOutcomeSummary({ outcome }: { outcome?: Partial<IsaaOutcome> }) {
  if (!outcome) return null
  const severity = resolveIsaaSeverityLevel(outcome)
  const guidance = severity ? ISAA_SEVERITY_GUIDANCE[severity] : null

  return (
    <section className="rounded-el border border-line-faint bg-oat p-4" aria-label="Questionnaire outcome">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">Screening guidance</p>
          <p className="mt-1 text-base font-extrabold text-espresso">
            {isaaRecommendationLabel(outcome.recommendation)}
          </p>
        </div>
        <QuestionnaireSeverityBadge level={severity} showPending />
      </div>
      {(guidance?.summary || outcome.reason) && <p className="mt-3 text-sm leading-6 text-taupe-dark">{guidance?.summary || outcome.reason}</p>}
      <p className="mt-2 text-xs leading-5 text-taupe">This is a questionnaire concern level, not a clinician-assigned autism severity rating.</p>
      {guidance && (
        <div className="mt-3 rounded-el border border-line-faint bg-card px-3 py-2.5 text-xs leading-5 text-taupe-dark">
          <p><strong className="font-extrabold text-espresso">Professional follow-up:</strong> {guidance.professionalSupport}</p>
          <p className="mt-1"><strong className="font-extrabold text-espresso">Repeating:</strong> {guidance.repeatGuidance}</p>
        </div>
      )}
    </section>
  )
}

function Skeleton() {
  return (
    <main className="min-h-[100dvh] bg-oat px-5 py-8 text-ink-body">
      <div className="mx-auto max-w-6xl animate-pulse space-y-5">
        <div className="h-14 rounded-card bg-oat-deep" />
        <div className="grid gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-24 rounded-card bg-card shadow-sm" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="h-80 rounded-card bg-card shadow-sm" />
          <div className="h-96 rounded-card bg-card shadow-sm" />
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
  const [chats, setChats] = useState<SysaChat[]>([])
  const [account, setAccount] = useState<SysaAccount | null>(null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [actionBusy, setActionBusy] = useState("")
  const [query, setQuery] = useState("")
  const [chatFilter, setChatFilter] = useState<ChatFilter>("all")
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([])
  const [chatsBulkDeleteOpen, setChatsBulkDeleteOpen] = useState(false)
  const [newUser, setNewUser] = useState({ name: "", email: "", phone: "", password: "", role: "clinician" })
  const [detailTarget, setDetailTarget] = useState<SysaUser | null>(null)
  const [profileDraft, setProfileDraft] = useState({ name: "", email: "", phone: "" })
  const [resetTarget, setResetTarget] = useState<SysaUser | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SysaUser | null>(null)
  const [chatDeleteTarget, setChatDeleteTarget] = useState<SysaChat | null>(null)
  const [chatViewTarget, setChatViewTarget] = useState<SysaChat | null>(null)
  const [resetPassword, setResetPassword] = useState("")
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar, ready: sidebarReady } = useSidebarCollapse("sysa:sidebar")
  const [activeView, setActiveView] = useState<AdminView>("accounts")
  const [createOpen, setCreateOpen] = useState(false)
  const [createInviteError, setCreateInviteError] = useState("")
  const [bulkInviteOpen, setBulkInviteOpen] = useState(false)
  const [bulkInviteFile, setBulkInviteFile] = useState<File | null>(null)
  const [bulkInvitePreview, setBulkInvitePreview] = useState<{ email: string; role: string }[] | null>(null)
  const [bulkInviteError, setBulkInviteError] = useState("")
  const accountNameIsLong = (account?.name || "").length > 18

  const loadData = async () => {
    const [usersRes, requestsRes, chatsRes, sessionRes] = await Promise.all([
      fetch("/api/sysa/users", { cache: "no-store" }),
      fetch("/api/sysa/reset-requests", { cache: "no-store" }),
      fetch("/api/sysa/chats", { cache: "no-store" }),
      fetch("/api/sysa/session", { cache: "no-store" }),
    ])

    if (usersRes.status === 401 || requestsRes.status === 401 || chatsRes.status === 401 || sessionRes.status === 401) {
      setAuthenticated(false)
      return
    }

    if (!usersRes.ok) throw new Error("Accounts could not be loaded.")

    const usersData = await usersRes.json()
    const requestsData = requestsRes.ok ? await requestsRes.json().catch(() => ({ requests: [] })) : { requests: [] }
    const chatsData = chatsRes.ok ? await chatsRes.json().catch(() => ({ chats: [] })) : { chats: [] }
    const sessionData = sessionRes.ok ? await sessionRes.json().catch(() => ({ account: null })) : { account: null }
    setUsers(usersData.users || [])
    setRequests(requestsData.requests || [])
    setChats(chatsData.chats || [])
    setAccount(sessionData.account || null)
    setAuthenticated(true)
  }

  const refreshData = async (failureMessage = "Data could not be refreshed.") => {
    if (refreshing) return
    setRefreshing(true)
    setError("")
    setMessage("")
    try {
      await loadData()
      setMessage("Data refreshed.")
    } catch {
      setError(failureMessage)
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadData().catch(() => setAuthenticated(false))
  }, [])

  useEffect(() => {
    setQuery("")
  }, [activeView])

  useEffect(() => {
    const modalOpen = Boolean(
      bulkInviteOpen || createOpen || detailTarget || deleteTarget || chatViewTarget || chatDeleteTarget || chatsBulkDeleteOpen || resetTarget,
    )
    if (!modalOpen) return

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    const previousPaddingRight = document.body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    const focusableSelector = "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"

    document.body.style.overflow = "hidden"
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`
    }

    const frame = requestAnimationFrame(() => {
      const dialog = document.querySelector<HTMLElement>("[role='dialog'][aria-modal='true'], [role='alertdialog'][aria-modal='true']")
      ;(dialog?.querySelector<HTMLElement>("[data-autofocus]") || dialog?.querySelector<HTMLElement>(focusableSelector) || dialog)?.focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      const dialog = document.querySelector<HTMLElement>("[role='dialog'][aria-modal='true'], [role='alertdialog'][aria-modal='true']")
      if (!dialog) return
      if (event.key === "Escape") {
        event.preventDefault()
        if (bulkInviteOpen) setBulkInviteOpen(false)
        else if (createOpen) setCreateOpen(false)
        else if (detailTarget) setDetailTarget(null)
        else if (deleteTarget) setDeleteTarget(null)
        else if (chatViewTarget) setChatViewTarget(null)
        else if (chatDeleteTarget) setChatDeleteTarget(null)
        else if (chatsBulkDeleteOpen) setChatsBulkDeleteOpen(false)
        else if (resetTarget) setResetTarget(null)
        return
      }
      if (event.key !== "Tab") return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector))
      if (!focusable.length) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPaddingRight
      previousFocus?.focus()
    }
  }, [bulkInviteOpen, chatDeleteTarget, chatViewTarget, chatsBulkDeleteOpen, createOpen, deleteTarget, detailTarget, resetTarget])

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
    setChats([])
    setEmail("")
    setPassword("")
    setAuthenticated(false)
  }

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreateInviteError("")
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
      setNewUser({ name: "", email: "", phone: "", password: "", role: "clinician" })
      setCreateOpen(false)
      setMessage(data.emailSent === false ? "Account created. Onboarding email could not be sent." : "Account created and onboarding email sent.")
    } catch (err) {
      setCreateInviteError(err instanceof Error ? err.message : "Account could not be created.")
    } finally {
      setActionBusy("")
    }
  }

  const parseBulkInviteCsv = (text: string) => {
    const rows = parseCsv(text)
    const firstRowIsHeader = rows[0]?.[0]?.trim().toLowerCase() === "email" && rows[0]?.[1]?.trim().toLowerCase() === "role"
    const dataRows = firstRowIsHeader ? rows.slice(1) : rows
    if (!dataRows.length || dataRows.some((row) => row.length !== 2 || !row[0] || !row[1])) {
      throw new Error("Use a CSV with exactly two populated columns: email and role.")
    }
    return dataRows.map(([email, role]) => ({ email: email.trim(), role: role.trim() }))
  }

  const sendBulkInvites = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBulkInviteError("")
    setMessage("")
    if (!bulkInviteFile || !bulkInvitePreview) { setBulkInviteError("Choose a CSV file with email and role columns."); return }
    const invites = bulkInvitePreview
    setActionBusy("bulk")
    try { const res = await fetch("/api/sysa/users/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invites }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); const failed = Array.isArray(data.results) ? data.results.filter((item: { ok?: boolean }) => !item.ok) : []; if (failed.length) { setBulkInviteError(`${failed.length} invitation${failed.length === 1 ? "" : "s"} could not be sent. ${data.created} invitation${data.created === 1 ? "" : "s"} sent successfully.`); loadData(); return } setMessage(`${data.created} account setup invitation${data.created === 1 ? "" : "s"} sent.`); setBulkInviteOpen(false); setBulkInviteFile(null); setBulkInvitePreview(null); loadData() } catch (error) { setBulkInviteError(error instanceof Error ? error.message : "Bulk invitations could not be sent.") } finally { setActionBusy("") }
  }

  const selectBulkInviteFile = async (event: ChangeEvent<HTMLInputElement>) => {
    setBulkInviteError("")
    setBulkInvitePreview(null)
    const file = event.target.files?.[0] || null
    setBulkInviteFile(file)
    if (!file) return
    try {
      const invites = parseBulkInviteCsv(await file.text())
      setBulkInvitePreview(invites)
    } catch (error) {
      setBulkInviteError(error instanceof Error ? error.message : "Could not read that CSV file.")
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

  const deleteChat = async () => {
    if (!chatDeleteTarget) return

    setActionBusy(chatDeleteTarget._id)
    setError("")
    setMessage("")
    try {
      const res = await fetch(`/api/sysa/chats/${encodeURIComponent(chatDeleteTarget._id)}`, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Chat could not be deleted.")
      setChats((current) => current.filter((item) => item._id !== chatDeleteTarget._id))
      setMessage("Saved chat deleted.")
      setChatDeleteTarget(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat could not be deleted.")
    } finally {
      setActionBusy("")
    }
  }

  const deleteSelectedChats = async () => {
    if (selectedChatIds.length < 1) return

    setActionBusy("bulk-delete-chats")
    setError("")
    setMessage("")
    try {
      const res = await fetch("/api/sysa/chats/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedChatIds }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Chats could not be deleted.")
      const deletedIds = new Set(selectedChatIds)
      setChats((current) => current.filter((item) => !deletedIds.has(item._id)))
      setMessage(`${data.deleted ?? selectedChatIds.length} chat${(data.deleted ?? selectedChatIds.length) === 1 ? "" : "s"} deleted.`)
      setSelectedChatIds([])
      setChatsBulkDeleteOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chats could not be deleted.")
    } finally {
      setActionBusy("")
    }
  }

  const openChat = async (chat: SysaChat) => {
    setActionBusy(`open:${chat._id}`)
    setError("")
    try {
      const res = await fetch(`/api/sysa/chats/${encodeURIComponent(chat._id)}`, { cache: "no-store" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Chat could not be opened.")
      setChatViewTarget(data.chat || chat)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat could not be opened.")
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

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase()
    return chats.filter(
      (chat) =>
        (chatFilter === "all" || (chatFilter === "questionnaire" ? chat.sessionType === "isaa_questionnaire" : chat.sessionType !== "isaa_questionnaire")) &&
        (!q || String(chat.title || "").toLowerCase().includes(q) || String(chat.ownerClientId || "").toLowerCase().includes(q) || String(chat.chatId || "").toLowerCase().includes(q) || chat._id.toLowerCase().includes(q)),
    )
  }, [chats, query, chatFilter])

  useEffect(() => {
    const visibleIds = new Set(filteredChats.map((chat) => chat._id))
    setSelectedChatIds((current) => current.filter((id) => visibleIds.has(id)))
  }, [filteredChats])

  const allVisibleChatsSelected = filteredChats.length > 0 && filteredChats.every((chat) => selectedChatIds.includes(chat._id))

  const toggleChatSelected = (id: string) => {
    setSelectedChatIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  const toggleAllVisibleChatsSelected = () => {
    setSelectedChatIds(allVisibleChatsSelected ? [] : filteredChats.map((chat) => chat._id))
  }

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((user) => user.active).length,
      inactive: users.filter((user) => !user.active).length,
      openRequests: requests.length,
      chats: chats.length,
      admins: users.filter((user) => user.role === "admin").length,
      labeledChats: chats.filter((chat) => chat.clinicianLabels?.labeledAt).length,
    }),
    [users, requests, chats],
  )

  const metricCards = [
    { label: "Total accounts", value: stats.total, supporting: `${stats.admins} administrators`, icon: Users },
    { label: "Active", value: stats.active, supporting: "Ready for review work", icon: UserRoundCheck },
    { label: "Inactive", value: stats.inactive, supporting: "Access paused", icon: UserRoundX },
    { label: "Open requests", value: stats.openRequests, supporting: "Password support", icon: Activity },
    { label: "Screening records", value: stats.chats, supporting: "Caregiver chats and questionnaires", icon: MessageSquareText },
  ]
  const viewCopy: Record<AdminView, { eyebrow: string; title: string; lead: string }> = {
    accounts: {
      eyebrow: "Account operations",
      title: "Manage access",
      lead: "Review accounts, roles, status, and account activity.",
    },
    requests: {
      eyebrow: "Password support",
      title: "Password requests",
      lead: "Review open account recovery requests from the self-serve reset flow.",
    },
    chats: {
      eyebrow: "Screening records",
      title: "Caregiver records",
      lead: "Review saved screening sessions and permanently remove records when required.",
    },
    settings: {
      eyebrow: "Account",
      title: "Profile & settings",
      lead: "Review your administrator account and manage your sign-in settings.",
    },
  }

  if (authenticated === null) return <Skeleton />

  if (!authenticated) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-espresso px-5">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center gap-2.5">
            <BrandMark className="h-10 w-10" />
            <span className="leading-tight">
              <span className="block font-display text-xl text-white">Vaakya</span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#A9B5BE]">
                Account administration
              </span>
            </span>
          </div>

          <div className="rounded-card bg-card p-7 shadow-lift sm:p-8">
            <div className="mb-7">
              <span className="grid h-11 w-11 place-items-center rounded-el bg-peach text-terra-deep">
                <ShieldCheck size={20} />
              </span>
              <h1 className="mt-4 font-display text-[1.7rem] text-espresso">Administrator sign in</h1>
              <p className="mt-2 text-sm leading-6 text-taupe">
                Manage reviewer accounts and password support requests.
              </p>
            </div>

            <form onSubmit={login} className="space-y-4">
              <label className="block">
                <span className="field-label">Email</span>
                <span className="field relative px-0">
                  <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-taupe-light" aria-hidden="true" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-full w-full rounded-[10px] bg-transparent px-12 text-sm text-espresso outline-none"
                    autoComplete="email"
                    required
                  />
                </span>
              </label>
              <label className="block">
                <span className="flex items-center justify-between">
                  <span className="field-label">Password</span>
                  <Link href="/forgot-password" className="text-xs font-bold text-terra-deep hover:underline">
                    Forgot password?
                  </Link>
                </span>
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  required
                  icon={<LockKeyhole size={16} className="shrink-0 text-taupe-light" />}
                  wrapperClassName="field relative px-0"
                  inputClassName="h-full w-full rounded-[10px] bg-transparent py-0 pl-12 pr-12 text-sm text-espresso outline-none"
                  toggleClassName="absolute right-1.5 top-1/2 -translate-y-1/2 text-taupe transition hover:text-terra-deep"
                />
              </label>
              {error && (
                <p className="note-danger" role="alert">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  {error}
                </p>
              )}
              <button type="submit" disabled={loading} className="btn-primary h-12 w-full">
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>
          <div className="mt-5 flex items-center justify-between gap-4 text-xs font-bold text-[#A9B5BE]">
            <Link href="/" className="transition hover:text-white">Back to home</Link>
            <Link href="/login" className="transition hover:text-white">Reviewer sign in</Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat text-ink-body lg:flex-row">
      <Sidebar
        collapsed={sidebarCollapsed}
        ready={sidebarReady}
        toggle={toggleSidebar}
        mobile="bar"
        barWrap
        className="shadow-[0_12px_28px_-24px_rgba(45,36,34,0.7)] lg:shadow-none"
      >
        <SidebarHeader mark={<BrandMark className="h-10 w-10" />} title="Vaakya" subtitle="Administration" />

        <SidebarDivider />
        <SidebarToggle />
        <SidebarDivider />

        <SidebarNav label="Admin" className="mt-4 space-y-3">
          {CONSOLE_NAV_ITEMS.map((item) => (
            <SidebarItem
              key={item.key}
              icon={item.icon}
              label={item.label}
              active={activeView === item.key}
              badge={item.key === "requests" && stats.openRequests > 0 ? stats.openRequests : undefined}
              onClick={() => setActiveView(item.key as AdminView)}
            />
          ))}
        </SidebarNav>

        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto pt-1 lg:hidden" aria-label="Admin">
          {CONSOLE_NAV_ITEMS.map((item) => (
            <button
              type="button"
              key={item.key}
              onClick={() => setActiveView(item.key as AdminView)}
              aria-pressed={activeView === item.key}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-el px-3 text-xs font-bold transition ${
                activeView === item.key ? "bg-terra text-white" : "text-[#C7D0D7] hover:bg-white/[0.07]"
              }`}
            >
              <item.icon size={16} />
              {item.label}
              {item.key === "requests" && stats.openRequests > 0 && (
                <span className="rounded-full bg-crimson px-1.5 py-0.5 text-[10px] text-white">
                  {stats.openRequests}
                </span>
              )}
            </button>
          ))}
          <button type="button" onClick={() => setActiveView("settings")} aria-pressed={activeView === "settings"} className={`grid h-10 w-10 shrink-0 place-items-center rounded-el transition ${activeView === "settings" ? "bg-terra text-white" : "text-[#C7D0D7] hover:bg-white/[0.07]"}`} aria-label="Profile and settings">
            <Settings size={16} />
          </button>
        </nav>

        <div className="hidden lg:mt-auto lg:block">
          <SidebarFooter>
            {sidebarCollapsed ? (
              <>
                <button type="button" onClick={() => setActiveView("settings")} className="flex h-11 w-full items-center rounded-el transition hover:bg-[rgba(255,248,242,0.07)]" aria-label="Profile and settings">
                  <span className="sb-cell">
                    <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-extrabold" style={avatarColorStyle(account?.avatarColor)}>
                      {initials(account?.name || "?")}
                    </span>
                  </span>
                  <span className="sb-fade min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-[#FFF8F2]">{account?.name || "System administrator"}</span>
                    <span className="block text-[11px] text-[#A99B92]">Account settings</span>
                  </span>
                </button>
              </>
            ) : (
              <div className={`flex w-full gap-2 ${accountNameIsLong ? "flex-col" : "items-center"}`}>
                <button type="button" onClick={() => setActiveView("settings")} className="flex h-11 min-w-0 flex-1 items-center rounded-el transition hover:bg-[rgba(255,248,242,0.07)]" aria-label="Profile and settings">
                  <span className="grid h-11 w-11 shrink-0 place-items-center">
                    <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-extrabold" style={avatarColorStyle(account?.avatarColor)}>
                      {initials(account?.name || "?")}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-bold text-[#FFF8F2]">{account?.name || "System administrator"}</span>
                    <span className="block truncate text-[11px] text-[#A99B92]">Account settings</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className={`flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-el border border-[rgba(255,248,242,0.2)] px-2.5 text-xs font-bold text-[#CFC2BA] transition hover:border-crimson hover:text-[#FFB4A6] ${accountNameIsLong ? "w-full" : ""}`}
                >
                  <LogOut size={14} />
                  Log out
                </button>
              </div>
            )}
            <SidebarItem
              outlined
              icon={RefreshCw}
              iconNode={<RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />}
              label={refreshing ? "Refreshing..." : "Refresh"}
              onClick={() => refreshData()}
              disabled={refreshing}
            />
            {sidebarCollapsed && <SidebarItem outlined icon={LogOut} label="Log out" tone="danger" onClick={signOut} />}
          </SidebarFooter>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => refreshData()}
            disabled={refreshing}
            className="flex h-10 items-center justify-center gap-2 rounded-el border border-[rgba(255,248,242,0.2)] px-3 text-sm font-bold text-[#CFC2BA] transition hover:border-[rgba(255,248,242,0.45)] hover:text-[#FFF8F2]"
            aria-label={refreshing ? "Refreshing data" : "Refresh data"}
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
          <button
            type="button"
            onClick={signOut}
            className="flex h-10 items-center justify-center gap-2 rounded-el border border-[rgba(255,248,242,0.2)] px-3 text-sm font-bold text-[#CFC2BA] transition hover:border-crimson hover:text-[#FFB4A6]"
            aria-label="Log out"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </Sidebar>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-[min(100%,1360px)]">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow">{viewCopy[activeView].eyebrow}</p>
              <h1 className="mt-3 font-display text-[2rem] leading-tight sm:text-[2.4rem]">
                {viewCopy[activeView].title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-taupe">
                {viewCopy[activeView].lead}
              </p>
            </div>
            {activeView === "accounts" || activeView === "chats" ? (
              <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
                <label className="field mt-0 h-11 w-full sm:w-80">
                  <span className="sr-only">{activeView === "accounts" ? "Search reviewer accounts" : "Search screening records"}</span>
                  <Search size={15} className="shrink-0 text-taupe-light" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={activeView === "accounts" ? "Search accounts" : "Search chats"}
                    className="field-input"
                  />
                </label>
                {activeView === "accounts" ? (
                  <>
                  <button type="button" onClick={() => setBulkInviteOpen(true)} className="btn-secondary h-11 shrink-0">Bulk invite</button>
                  <button type="button" onClick={() => { setCreateInviteError(""); setCreateOpen(true) }} className="btn-primary h-11 shrink-0">
                    <Plus size={16} />
                    Invite reviewer
                  </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => refreshData("Chats could not be refreshed.")}
                    disabled={refreshing}
                    aria-busy={refreshing}
                    className="btn-secondary h-11 min-w-[132px] shrink-0 disabled:opacity-60"
                  >
                    <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                    {refreshing ? "Refreshing..." : "Refresh"}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => refreshData("Requests could not be refreshed.")}
                disabled={refreshing}
                aria-busy={refreshing}
                className="btn-secondary h-11 min-w-[132px] shrink-0 disabled:opacity-60"
              >
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            )}
          </div>

          {(message || error) && (
            <div className={`mb-6 ${error ? "note-danger" : "note-ok"}`} role={error ? "alert" : "status"}>
              {error ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--sage)]" />}
              {error || message}
            </div>
          )}

          {activeView === "settings" ? (
            <div className="max-w-4xl">
              {account && <SystemAdminSettingsForm account={account} onSaved={(nextAccount) => setAccount(nextAccount)} />}
            </div>
          ) : activeView === "accounts" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {metricCards.map((metric) => {
                  const MetricIcon = metric.icon
                  return (
                    <div key={metric.label} className="panel px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-taupe">{metric.label}</p>
                          <p className="mt-2 font-display text-3xl font-semibold leading-none text-espresso">{metric.value}</p>
                        </div>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-el bg-peach-light text-terra-deep">
                          <MetricIcon size={18} />
                        </span>
                      </div>
                      <p className="mt-3 text-xs font-semibold text-taupe-light">{metric.supporting}</p>
                    </div>
                  )
                })}
              </div>

              <section id="accounts" className="panel mt-6 overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-line-faint px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-espresso">Reviewer accounts</h2>
                    <p className="mt-0.5 text-xs font-semibold text-taupe-light">
                      {filteredUsers.length} {filteredUsers.length === 1 ? "account" : "accounts"} shown
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-full">
                    {/* Last login is dropped between lg and xl: with the sidebar expanded at
                        1024px the content area is only ~696px, too narrow for five columns. */}
                    <div className="hidden gap-3 border-b border-line-faint bg-oat px-5 py-2.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:grid lg:grid-cols-[minmax(180px,1fr)_148px_96px_168px] xl:grid-cols-[minmax(200px,1fr)_148px_96px_108px_168px]">
                      <span>Account</span>
                      <span>Role</span>
                      <span>Status</span>
                      <span className="hidden xl:block">Last login</span>
                      <span className="text-right">Actions</span>
                    </div>

                    <div className="divide-y divide-[var(--line-faint)]">
                      {filteredUsers.length === 0 ? (
                        <div className="px-5 py-14 text-center">
                          <Search size={18} className="mx-auto text-taupe-light" />
                          <p className="mt-3 text-sm font-bold text-espresso">No matching accounts</p>
                          <p className="mt-1 text-xs leading-5 text-taupe">No accounts match the current search filters.</p>
                        </div>
                      ) : (
                        filteredUsers.map((user) => (
                          <div key={user._id} className="grid gap-4 px-5 py-4 transition-colors hover:bg-peach-light/40 lg:grid-cols-[minmax(180px,1fr)_148px_96px_168px] lg:items-center lg:gap-3 xl:grid-cols-[minmax(200px,1fr)_148px_96px_108px_168px]">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-extrabold ${roleAvatarClass(user.role)}`}>
                                {initials(user.name)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-espresso">{user.name}</p>
                                <p className="break-all text-xs font-semibold text-taupe-light lg:truncate">{user.email}</p>
                              </div>
                            </div>
                            <div>
                              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:hidden">
                                Role
                              </p>
                              <Select
                                size="sm"
                                value={user.role}
                                onChange={(role) => updateUser(user._id, { role })}
                                options={ROLE_OPTIONS}
                              />
                            </div>
                            <div>
                              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:hidden">
                                Status
                              </p>
                              <span className={user.active ? "stamp stamp-ok" : "stamp"}>
                                {user.active ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <div className="lg:hidden xl:block">
                              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:hidden">
                                Last sign in
                              </p>
                              <p className="text-xs font-semibold text-taupe">{formatDate(user.lastLoginAt)}</p>
                            </div>
                            <div className="flex items-center gap-1.5 lg:justify-end">
                              <button
                                type="button"
                                title="View account details"
                                onClick={() => {
                                  setDetailTarget(user)
                                  setProfileDraft({ name: user.name, email: user.email, phone: user.phone || "" })
                                }}
                                className="grid h-9 w-9 place-items-center rounded-el border border-line bg-card text-taupe transition hover:border-terra/40 hover:text-terra"
                              >
                                <Info size={15} />
                              </button>
                              <button
                                type="button"
                                title="Reset password"
                                onClick={() => setResetTarget(user)}
                                disabled={actionBusy === user._id}
                                className="grid h-9 w-9 place-items-center rounded-el border border-line bg-card text-taupe transition hover:border-terra/40 hover:text-terra disabled:opacity-50"
                              >
                                <Key size={15} />
                              </button>
                              <button
                                type="button"
                                title={user.active ? "Disable account" : "Reactivate account"}
                                aria-label={user.active ? `Disable ${user.name}` : `Reactivate ${user.name}`}
                                onClick={() => updateUser(user._id, { active: !user.active })}
                                disabled={actionBusy === user._id}
                                className={`grid h-9 w-9 place-items-center rounded-el border border-line bg-card text-taupe transition disabled:opacity-50 ${
                                  user.active
                                    ? "hover:border-crimson/40 hover:text-crimson"
                                    : "hover:border-sage/40 hover:text-sage"
                                }`}
                              >
                                {user.active ? <UserRoundX size={15} /> : <UserRoundCheck size={15} />}
                              </button>
                              <button
                                type="button"
                                title="Delete account"
                                onClick={() => setDeleteTarget(user)}
                                disabled={actionBusy === user._id}
                                className="grid h-9 w-9 place-items-center rounded-el border border-line bg-card text-taupe transition hover:border-crimson/40 hover:text-crimson disabled:opacity-50"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : activeView === "requests" ? (
            <section className="panel overflow-hidden">
                <div className="border-b border-line-faint px-5 py-4">
                  <h2 className="text-base font-extrabold text-espresso">Password requests</h2>
                  <p className="mt-0.5 text-xs text-taupe">Open account recovery requests.</p>
                </div>
                {requests.length > 0 && (
                  <div className="hidden grid-cols-[minmax(0,1fr)_110px_170px] gap-3 border-b border-line-faint bg-oat px-5 py-2.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light md:grid">
                    <span>Requester</span>
                    <span>Date</span>
                    <span className="text-right">Actions</span>
                  </div>
                )}
                <div className="divide-y divide-[var(--line-faint)]">
                  {requests.length === 0 ? (
                    <div className="px-5 py-8 text-center">
                      <CheckCircle2 size={18} className="mx-auto text-[var(--sage)]" />
                      <p className="mt-3 text-sm font-bold text-espresso">No open requests</p>
                      <p className="mt-1 text-xs leading-5 text-taupe">No account recovery requests are open.</p>
                    </div>
                  ) : (
                    requests.map((request) => (
                      <div key={request._id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_110px_170px] md:items-center">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-el bg-peach-light text-terra">
                            <Mail size={15} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="break-all text-sm font-bold text-espresso">{request.email}</p>
                            <p className="mt-0.5 text-xs font-semibold text-taupe-light md:hidden">
                              {formatDate(request.createdAt)}
                            </p>
                          </div>
                        </div>
                        <p className="hidden text-xs font-semibold text-taupe md:block">
                          {formatDate(request.createdAt)}
                        </p>
                        <div className="grid grid-cols-2 gap-2 md:justify-end">
                          <button
                            type="button"
                            onClick={() => resolveRequest(request._id, "resolved")}
                            disabled={actionBusy === request._id}
                            className="btn-primary h-9 px-3 text-xs"
                          >
                            Resolved
                          </button>
                          <button
                            type="button"
                            onClick={() => resolveRequest(request._id, "dismissed")}
                            disabled={actionBusy === request._id}
                            className="btn-secondary h-9 px-3 text-xs"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
          ) : (
            <section className="panel overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-line-faint px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-espresso">Caregiver records</h2>
                  <p className="mt-0.5 text-xs font-semibold text-taupe-light">
                    {filteredChats.length} {filteredChats.length === 1 ? "chat" : "chats"} shown
                  </p>
                </div>
                <div className="flex gap-1 rounded-full bg-oat-deep p-1">
                  {([ ["all", "All"], ["questionnaire", "Questionnaires"], ["chat", "Chats"] ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setChatFilter(value)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${chatFilter === value ? "bg-card text-espresso shadow-sm" : "text-taupe hover:text-espresso"}`}>{label}</button>)}
                </div>
                {selectedChatIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setChatsBulkDeleteOpen(true)}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-el border border-crimson/30 bg-card px-3 text-xs font-bold text-crimson transition hover:bg-crimson-wash"
                  >
                    <Trash2 size={14} />
                    Delete selected ({selectedChatIds.length})
                  </button>
                )}
                <a
                  href="/api/sysa/classifier-export"
                  className={`btn-secondary h-9 px-3 text-xs ${stats.labeledChats === 0 ? "pointer-events-none opacity-50" : ""}`}
                  aria-disabled={stats.labeledChats === 0}
                  title={stats.labeledChats === 0 ? "No clinician-labeled sessions yet" : `Export ${stats.labeledChats} clinician-labeled session${stats.labeledChats === 1 ? "" : "s"} as JSONL`}
                >
                  <Download size={14} />
                  Export training data ({stats.labeledChats})
                </a>
                <span className="stamp stamp-danger">Permanent removal</span>
              </div>

              <div className="hidden grid-cols-[28px_minmax(0,1fr)_120px_170px_170px] gap-3 border-b border-line-faint bg-oat px-5 py-2.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:grid">
                <span className="flex items-center">
                  <input
                    type="checkbox"
                    aria-label="Select all shown chats"
                    checked={allVisibleChatsSelected}
                    onChange={toggleAllVisibleChatsSelected}
                    className="h-4 w-4 rounded border-line accent-terra"
                  />
                </span>
                <span>Chat</span>
                <span>Messages</span>
                <span>Updated</span>
                <span className="text-right">Actions</span>
              </div>

              <div className="divide-y divide-[var(--line-faint)]">
                {filteredChats.length === 0 ? (
                  <div className="px-5 py-14 text-center">
                    <MessageSquareText size={18} className="mx-auto text-taupe-light" />
                    <p className="mt-3 text-sm font-bold text-espresso">No matching chats</p>
                    <p className="mt-1 text-xs leading-5 text-taupe">No caregiver records match the current search.</p>
                  </div>
                ) : (
                  filteredChats.map((chat) => (
                    <div
                      key={chat._id}
                      className="grid gap-4 px-5 py-4 transition-colors hover:bg-peach-light/30 lg:grid-cols-[28px_minmax(0,1fr)_170px] lg:items-center lg:gap-3"
                    >
                      <span className="flex items-center">
                        <input
                          type="checkbox"
                          aria-label={`Select ${chat.title || "saved chat"}`}
                          checked={selectedChatIds.includes(chat._id)}
                          onChange={() => toggleChatSelected(chat._id)}
                          className="h-4 w-4 rounded border-line accent-terra"
                        />
                      </span>
                      <button
                        type="button"
                        aria-label={`Open ${chat.title || "saved chat"}`}
                        onClick={() => openChat(chat)}
                        className="grid min-w-0 gap-4 rounded-el text-left transition focus-visible:bg-peach-light/60 lg:grid-cols-[minmax(0,1fr)_120px_170px] lg:items-center lg:gap-3"
                      >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-el bg-peach-light text-terra-deep">
                          <MessageSquareText size={17} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-espresso">{chat.title || "Untitled screening"}</p>
                          <p className="mt-0.5 text-xs font-semibold text-taupe">
                            {chat.sessionType === "isaa_questionnaire" ? "Questionnaire session" : "Screening conversation"}
                          </p>
                          {chat.sessionType === "isaa_questionnaire" && (
                            <QuestionnaireSeverityBadge
                              level={resolveIsaaSeverityLevel(chat.isaa?.outcome)}
                              showPending={Boolean(chat.isaa?.outcome)}
                              className="mt-2"
                            />
                          )}
                          {chat.clinicianLabels?.labeledAt && <span className="stamp stamp-ok mt-2">Labeled</span>}
                          {chat.deletedAt && <span className="stamp mt-2">Deleted by user</span>}
                        </div>
                      </div>
                      <div>
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:hidden">Messages</p>
                        <p className="text-sm font-bold text-espresso">{chat.messageCount ?? 0}</p>
                      </div>
                      <div>
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-taupe-light lg:hidden">Updated</p>
                        <p className="text-xs font-semibold text-taupe">{formatDateTime(chat.updatedAt || chat.insertedAt || chat.createdAt)}</p>
                      </div>
                      </button>
                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setChatDeleteTarget(chat)}
                          disabled={actionBusy === chat._id}
                          className="inline-flex h-9 items-center justify-center gap-2 rounded-el border border-crimson/30 bg-card px-3 text-xs font-bold text-crimson transition hover:bg-crimson-wash disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                          Delete permanently
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </div>
      </main>

      {bulkInviteOpen && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-espresso/40 px-5 backdrop-blur-sm" onClick={() => { setBulkInviteOpen(false); setBulkInviteError(""); setBulkInviteFile(null); setBulkInvitePreview(null) }}>
          <form role="dialog" aria-modal="true" aria-labelledby="bulk-invite-title" onClick={(event) => event.stopPropagation()} onSubmit={sendBulkInvites} className="w-full max-w-xl rounded-card bg-card p-6 shadow-lift">
            <div className="flex items-start justify-between gap-4"><div><h2 id="bulk-invite-title" className="text-lg font-extrabold text-espresso">Bulk invite reviewers</h2><p className="mt-1 text-sm leading-6 text-taupe">Upload a CSV with exactly two columns: email and role. Roles can be clinician or admin.</p></div><button type="button" onClick={() => { setBulkInviteOpen(false); setBulkInviteError(""); setBulkInviteFile(null); setBulkInvitePreview(null) }} className="grid h-9 w-9 place-items-center rounded-el text-taupe hover:bg-oat" aria-label="Close bulk invite"><X size={16} /></button></div>
            <label className="mt-5 block"><span className="field-label">Invitation CSV</span><span className="mt-1 flex items-center gap-3"><span className="btn-secondary inline-flex items-center gap-2"><Upload size={16} />Choose file</span><span className="truncate text-sm text-taupe">{bulkInviteFile ? bulkInviteFile.name : "No file chosen"}</span><input type="file" accept=".csv,text/csv" onChange={selectBulkInviteFile} className="sr-only" required /></span></label>
            {bulkInvitePreview ? (
              <div className="mt-3 overflow-hidden rounded-el border border-line-faint">
                <div className="flex items-center justify-between gap-3 bg-oat px-4 py-2.5"><p className="flex items-center gap-1.5 text-sm font-bold text-espresso"><CheckCircle2 size={15} className="text-[var(--sage)]" />{bulkInviteFile?.name}</p><span className="stamp stamp-terra">{bulkInvitePreview.length} invite{bulkInvitePreview.length === 1 ? "" : "s"}</span></div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-card"><tr className="border-b border-line-faint text-left text-[11px] font-bold uppercase tracking-wide text-taupe-light"><th className="px-4 py-2 font-bold">Email</th><th className="px-4 py-2 font-bold">Role</th></tr></thead>
                    <tbody>
                      {bulkInvitePreview.map((invite, index) => (
                        <tr key={`${invite.email}-${index}`} className="border-b border-line-faint last:border-0">
                          <td className="truncate px-4 py-2 text-espresso">{invite.email}</td>
                          <td className="px-4 py-2 text-taupe-dark">{invite.role}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-el bg-oat px-4 py-3 text-sm leading-6 text-taupe"><p className="font-bold text-espresso">Expected format</p><code className="mt-1 block font-mono text-xs">email,role<br />asha@example.com,clinician<br />ravi@example.com,admin</code></div>
            )}
            {bulkInviteError && <p className="note-danger mt-4"><AlertCircle size={16} className="mt-0.5 shrink-0" />{bulkInviteError}</p>}
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => { setBulkInviteOpen(false); setBulkInviteError(""); setBulkInviteFile(null); setBulkInvitePreview(null) }} className="btn-secondary">Cancel</button><button type="submit" disabled={actionBusy === "bulk" || !bulkInvitePreview} className="btn-primary disabled:opacity-60">{actionBusy === "bulk" ? "Sending..." : "Send invitations"}</button></div>
          </form>
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/40 px-5 backdrop-blur-sm"
          onClick={() => { setCreateOpen(false); setCreateInviteError("") }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-reviewer-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={createUser}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-y-auto rounded-card bg-card p-6 shadow-lift"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-el bg-peach text-terra-deep">
                  <Plus size={18} />
                </span>
                <div>
                  <h2 id="invite-reviewer-title" className="text-base font-extrabold text-espresso">
                    Invite reviewer
                  </h2>
                  <p className="mt-0.5 text-xs text-taupe">Creates access and sends a secure onboarding email.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setCreateOpen(false); setCreateInviteError("") }}
                className="grid h-9 w-9 place-items-center rounded-el text-taupe transition hover:bg-oat hover:text-espresso"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="field-label">Full name</span>
                <span className="field h-11">
                  <input
                    value={newUser.name}
                    onChange={(event) => setNewUser((prev) => ({ ...prev, name: event.target.value }))}
                    className="field-input"
                    required
                  />
                </span>
              </label>
              <label className="block">
                <span className="field-label">Email address</span>
                <span className="field h-11">
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(event) => setNewUser((prev) => ({ ...prev, email: event.target.value }))}
                    className="field-input"
                    autoComplete="email"
                    required
                  />
                </span>
              </label>
              <label className="block">
                <span className="field-label">Temporary password</span>
                <PasswordInput
                  value={newUser.password}
                  onChange={(value) => setNewUser((prev) => ({ ...prev, password: value }))}
                  required
                  wrapperClassName="field h-11"
                  inputClassName="field-input"
                />
              </label>
              <label className="block">
                <span className="field-label">Phone number</span>
                <span className="field h-11">
                  <input
                    type="tel"
                    value={newUser.phone}
                    onChange={(event) => setNewUser((prev) => ({ ...prev, phone: event.target.value }))}
                    className="field-input"
                    autoComplete="tel"
                    placeholder="Optional"
                  />
                </span>
              </label>
              <label className="block">
                <span className="field-label">Role</span>
                <Select
                  value={newUser.role}
                  onChange={(role) => setNewUser((prev) => ({ ...prev, role }))}
                  options={ROLE_OPTIONS}
                  className="mt-2"
                />
              </label>
            </div>

            {createInviteError && <p className="note-danger mt-4"><AlertCircle size={16} className="mt-0.5 shrink-0" />{createInviteError}</p>}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => { setCreateOpen(false); setCreateInviteError("") }} className="btn-secondary sm:min-w-28">
                Cancel
              </button>
              <button type="submit" disabled={actionBusy === "create"} className="btn-primary sm:min-w-36">
                {actionBusy === "create" ? "Sending invitation..." : "Send invitation"}
              </button>
            </div>
          </form>
        </div>
      )}

      {detailTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/45 px-4 py-4 backdrop-blur-sm"
          onClick={() => setDetailTarget(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-details-title"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-card bg-card shadow-lift"
          >
            <div className="shrink-0 bg-espresso px-6 py-4 text-[#FFF8F2]">
              <div className="flex items-start justify-between gap-5">
                <div className="flex min-w-0 items-center gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-peach text-base font-extrabold text-terra-deep">
                    {initials(detailTarget.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B9AAA1]">Account profile</p>
                    <h2 id="account-details-title" className="mt-1 truncate font-display text-[1.65rem] leading-tight text-[#FFF8F2]">
                      {detailTarget.name}
                    </h2>
                    <p className="mt-1 break-all text-sm font-semibold text-[#D8CCC5]">{detailTarget.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-el text-[#D8CCC5] transition hover:bg-[rgba(255,248,242,0.08)] hover:text-[#FFF8F2]"
                  aria-label="Close account details"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className={detailTarget.active ? "stamp stamp-ok" : "stamp"}>
                  {detailTarget.active ? "Active" : "Inactive"}
                </span>
                <span className="stamp stamp-terra">
                  {ROLE_OPTIONS.find((role) => role.value === detailTarget.role)?.label || detailTarget.role}
                </span>
                {detailTarget.passwordChangeRecommended && (
                  <span className="stamp stamp-danger">Password prompt pending</span>
                )}
                {detailTarget.canLabel === false && (
                  <span className="stamp stamp-danger">Cannot label cases</span>
                )}
              </div>
            </div>

            <div className="min-h-0 flex-1 overscroll-contain overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: "Created", value: formatDateTime(detailTarget.createdAt), icon: Plus },
                  { label: "Updated", value: formatDateTime(detailTarget.updatedAt), icon: RefreshCw },
                  { label: "Last sign in", value: formatDateTime(detailTarget.lastLoginAt), icon: LogOut },
                  { label: "Password changed", value: formatDateTime(detailTarget.passwordChangedAt), icon: Key },
                ].map((item) => (
                  <div key={item.label} className="rounded-el border border-line-faint bg-oat px-4 py-3">
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-taupe">
                      <item.icon size={13} />
                      {item.label}
                    </p>
                    <p className="mt-1 break-words text-sm font-bold text-espresso">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
                <section className="rounded-card border border-line-faint bg-card p-4">
                  <h3 className="font-sans text-sm font-extrabold text-espresso">Profile details</h3>
                  <form
                    className="mt-3 space-y-3"
                    onSubmit={(event) => {
                      event.preventDefault()
                      updateUser(detailTarget._id, profileDraft)
                    }}
                  >
                    <label className="block"><span className="field-label">Full name</span><span className="field h-10"><input value={profileDraft.name} onChange={(event) => setProfileDraft((current) => ({ ...current, name: event.target.value }))} className="field-input" required /></span></label>
                    <label className="block"><span className="field-label">Email</span><span className="field h-10"><input type="email" value={profileDraft.email} onChange={(event) => setProfileDraft((current) => ({ ...current, email: event.target.value }))} className="field-input" required /></span></label>
                    <label className="block"><span className="field-label">Phone number</span><span className="field h-10"><input type="tel" value={profileDraft.phone} onChange={(event) => setProfileDraft((current) => ({ ...current, phone: event.target.value }))} className="field-input" autoComplete="tel" placeholder="Not provided" /></span></label>
                    <button type="submit" disabled={actionBusy === detailTarget._id} className="btn-primary h-9 w-full text-xs disabled:opacity-60">Save profile</button>
                  </form>
                </section>

                <section className="rounded-card border border-line-faint bg-card p-4">
                  <h3 className="font-sans text-sm font-extrabold text-espresso">Security</h3>
                  <dl className="mt-3 space-y-3">
                    {[
                      { label: "Status", value: detailTarget.active ? "Active" : "Inactive" },
                      { label: "Case labeling", value: detailTarget.canLabel === false ? "Restricted" : "Allowed" },
                      { label: "Password prompt", value: detailTarget.passwordChangeRecommended ? "Pending" : "Not active" },
                      { label: "Prompt skipped", value: formatDateTime(detailTarget.passwordChangeSkippedAt) },
                    ].map((item) => (
                      <div key={item.label}>
                        <dt className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">{item.label}</dt>
                        <dd className="mt-0.5 break-words text-sm font-semibold text-espresso">{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>

            </div>

            <div className="shrink-0 flex flex-col-reverse gap-2 border-t border-line-faint bg-oat px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => updateUser(detailTarget._id, { active: !detailTarget.active })}
                disabled={actionBusy === detailTarget._id}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-el border px-4 text-sm font-bold transition disabled:opacity-50 ${
                  detailTarget.active
                    ? "border-crimson/30 bg-card text-crimson hover:bg-crimson-wash"
                    : "border-sage/30 bg-card text-sage hover:bg-sage-wash"
                }`}
              >
                {detailTarget.active ? <UserRoundX size={15} /> : <UserRoundCheck size={15} />}
                {detailTarget.active ? "Disable account" : "Reactivate account"}
              </button>
              <button
                type="button"
                title="Toggle whether this account can save clinical labels"
                onClick={() => updateUser(detailTarget._id, { canLabel: detailTarget.canLabel === false })}
                disabled={actionBusy === detailTarget._id}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-el border px-4 text-sm font-bold transition disabled:opacity-50 ${
                  detailTarget.canLabel === false
                    ? "border-sage/30 bg-card text-sage hover:bg-sage-wash"
                    : "border-crimson/30 bg-card text-crimson hover:bg-crimson-wash"
                }`}
              >
                <ShieldOff size={15} />
                {detailTarget.canLabel === false ? "Allow case labeling" : "Restrict from case labeling"}
              </button>
              <button type="button" onClick={() => setResetTarget(detailTarget)} className="btn-secondary h-10">
                Reset password
              </button>
              {detailTarget.role === "admin" && (
                <button type="button" onClick={() => updateUser(detailTarget._id, { superAdmin: true })} disabled={actionBusy === detailTarget._id} className="btn-secondary h-10 disabled:opacity-50">
                  Grant super-admin access
                </button>
              )}
              <button type="button" onClick={() => setDetailTarget(null)} className="btn-secondary h-10">
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/40 px-5 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-description"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-card bg-card shadow-lift"
          >
            <div className="border-b border-crimson/15 bg-crimson-wash px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-el bg-card text-crimson">
                    <AlertTriangle size={19} />
                  </span>
                  <div>
                    <h2 id="delete-account-title" className="text-lg font-extrabold text-crimson">
                      Delete account
                    </h2>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-crimson/70">
                      Permanent action
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="grid h-9 w-9 place-items-center rounded-el text-crimson transition hover:bg-card/60"
                  aria-label="Close dialog"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="px-6 py-5">
              <p id="delete-account-description" className="text-sm leading-6 text-taupe">
                This will permanently remove access for{" "}
                <strong className="font-bold text-espresso">{deleteTarget.name}</strong>. This action cannot be
                undone.
              </p>
              <div className="mt-4 rounded-el bg-oat px-4 py-3">
                <p className="truncate text-sm font-bold text-espresso">{deleteTarget.name}</p>
                <p className="break-all text-xs font-semibold text-taupe">{deleteTarget.email}</p>
              </div>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setDeleteTarget(null)} className="btn-secondary sm:min-w-28">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteUser}
                  disabled={actionBusy === deleteTarget._id}
                  className="inline-flex h-11 items-center justify-center rounded-el bg-crimson px-5 text-sm font-bold text-[#FFF8F2] transition hover:bg-[#8f3232] disabled:opacity-50 sm:min-w-32"
                >
                  {actionBusy === deleteTarget._id ? "Deleting..." : "Delete account"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {chatViewTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/45 px-4 py-4 backdrop-blur-sm"
          onClick={() => setChatViewTarget(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-preview-title"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-card bg-card shadow-lift"
          >
            <div className="shrink-0 border-b border-line-faint bg-oat px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terra">Saved record</p>
                  <h2 id="chat-preview-title" className="mt-1 truncate font-display text-2xl leading-tight text-espresso">
                    {chatViewTarget.title || "Untitled screening"}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-taupe">
                    {chatViewTarget.messageCount ?? chatViewTarget.messages?.length ?? 0} messages · Updated{" "}
                    {formatDateTime(chatViewTarget.updatedAt || chatViewTarget.insertedAt || chatViewTarget.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChatViewTarget(null)}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-el text-taupe transition hover:bg-card hover:text-espresso"
                  aria-label="Close chat preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overscroll-contain overflow-y-auto px-4 py-5 sm:px-6">
              {chatViewTarget.sessionType === "isaa_questionnaire" ? (
                <div className="space-y-5">
                  <QuestionnaireOutcomeSummary outcome={chatViewTarget.isaa?.outcome} />
                  {(Object.keys(ISAA_DOMAINS) as IsaaDomain[]).map((domain) => {
                    const entries = ISAA_QUESTIONS.filter((question) => question.domain === domain && chatViewTarget.isaa?.answers?.[question.id] !== undefined)
                    if (!entries.length) return null
                    return <section key={domain} className="overflow-hidden rounded-el border border-line-faint"><div className="bg-oat px-4 py-3"><h3 className="text-sm font-extrabold text-espresso">{ISAA_DOMAINS[domain]}</h3></div><div className="divide-y divide-line-faint">{entries.map((question) => <div key={question.id} className="flex items-start justify-between gap-4 px-4 py-3"><p className="text-sm leading-6 text-taupe-dark">{question.prompt}</p><span className="shrink-0 stamp">{isaaAnswerLabel(chatViewTarget.isaa?.answers?.[question.id])}</span></div>)}</div></section>
                  })}
                </div>
              ) : !chatViewTarget.messages || chatViewTarget.messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-taupe">No messages are available for this chat.</p>
              ) : (
                <div className="space-y-4">
                  {chatViewTarget.messages.map((message, index) => {
                    const isCaregiver = message.role === "user"
                    return (
                      <article key={message.id || index} className={`flex gap-3 ${isCaregiver ? "flex-row-reverse" : ""}`}>
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${
                          isCaregiver ? "bg-oat-deep text-taupe-dark" : "bg-peach text-terra-deep"
                        }`}>
                          {isCaregiver ? "C" : "V"}
                        </span>
                        <div className={`max-w-[min(680px,86%)] rounded-el px-4 py-3 ${
                          isCaregiver
                            ? "rounded-tr-sm border border-line bg-card"
                            : "rounded-tl-sm border border-line-faint bg-peach-light"
                        }`}>
                          <p className="text-[11px] font-bold uppercase text-taupe-light">
                            {isCaregiver ? "Caregiver" : "Vaakya"}
                          </p>
                          <p className="prose-sm mt-1 whitespace-pre-wrap">{message.content || ""}</p>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="shrink-0 flex flex-col-reverse gap-2 border-t border-line-faint bg-oat px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button type="button" onClick={() => setChatViewTarget(null)} className="btn-secondary h-10">
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setChatDeleteTarget(chatViewTarget)
                  setChatViewTarget(null)
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-el border border-crimson/30 bg-card px-4 text-sm font-bold text-crimson transition hover:bg-crimson-wash"
              >
                <Trash2 size={15} />
                Delete saved chat
              </button>
            </div>
          </section>
        </div>
      )}

      {chatDeleteTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/40 px-5 backdrop-blur-sm"
          onClick={() => setChatDeleteTarget(null)}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-chat-title"
            aria-describedby="delete-chat-description"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-card bg-card shadow-lift"
          >
            <div className="border-b border-crimson/15 bg-crimson-wash px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-el bg-card text-crimson">
                    <AlertTriangle size={19} />
                  </span>
                  <div>
                    <h2 id="delete-chat-title" className="text-lg font-extrabold text-crimson">
                      Delete saved chat
                    </h2>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-crimson/70">
                      Permanent action
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setChatDeleteTarget(null)}
                  className="grid h-9 w-9 place-items-center rounded-el text-crimson transition hover:bg-card/60"
                  aria-label="Close dialog"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="px-6 py-5">
              <p id="delete-chat-description" className="text-sm leading-6 text-taupe">
                This will permanently remove the saved chat and any related share access. This action cannot be
                undone.
              </p>
              <div className="mt-4 rounded-el bg-oat px-4 py-3">
                <p className="truncate text-sm font-bold text-espresso">
                  {chatDeleteTarget.title || "Untitled screening"}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-taupe">
                  {chatDeleteTarget.sessionType === "isaa_questionnaire" ? "Questionnaire session" : "Screening conversation"}
                </p>
              </div>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setChatDeleteTarget(null)} className="btn-secondary sm:min-w-28">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteChat}
                  disabled={actionBusy === chatDeleteTarget._id}
                  className="inline-flex h-11 items-center justify-center rounded-el bg-crimson px-5 text-sm font-bold text-[#FFF8F2] transition hover:bg-[#8f3232] disabled:opacity-50 sm:min-w-32"
                >
                  {actionBusy === chatDeleteTarget._id ? "Deleting..." : "Delete saved chat"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {chatsBulkDeleteOpen && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/40 px-5 backdrop-blur-sm"
          onClick={() => setChatsBulkDeleteOpen(false)}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="bulk-delete-chats-title"
            aria-describedby="bulk-delete-chats-description"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-card bg-card shadow-lift"
          >
            <div className="border-b border-crimson/15 bg-crimson-wash px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-el bg-card text-crimson">
                    <AlertTriangle size={19} />
                  </span>
                  <div>
                    <h2 id="bulk-delete-chats-title" className="text-lg font-extrabold text-crimson">
                      Delete {selectedChatIds.length} selected {selectedChatIds.length === 1 ? "chat" : "chats"}
                    </h2>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-crimson/70">
                      Permanent action
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setChatsBulkDeleteOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-el text-crimson transition hover:bg-card/60"
                  aria-label="Close dialog"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="px-6 py-5">
              <p id="bulk-delete-chats-description" className="text-sm leading-6 text-taupe">
                This will permanently remove the selected saved chats — both questionnaire and conversational
                sessions — and any related share access. This action cannot be undone.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setChatsBulkDeleteOpen(false)} className="btn-secondary sm:min-w-28">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteSelectedChats}
                  disabled={actionBusy === "bulk-delete-chats"}
                  className="inline-flex h-11 items-center justify-center rounded-el bg-crimson px-5 text-sm font-bold text-[#FFF8F2] transition hover:bg-[#8f3232] disabled:opacity-50 sm:min-w-32"
                >
                  {actionBusy === "bulk-delete-chats" ? "Deleting..." : `Delete ${selectedChatIds.length} ${selectedChatIds.length === 1 ? "chat" : "chats"}`}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {resetTarget && (
        <div
          className="fixed inset-0 z-30 grid place-items-center bg-espresso/40 px-5 backdrop-blur-sm"
          onClick={() => setResetTarget(null)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-password-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={submitReset}
            className="w-full max-w-sm rounded-card bg-card p-6 shadow-lift"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-el bg-peach text-terra-deep">
                  <Key size={17} />
                </span>
                <h2 id="reset-password-title" className="text-base font-extrabold text-espresso">
                  Reset password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="grid h-9 w-9 place-items-center rounded-el text-taupe transition hover:bg-oat hover:text-espresso"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-sm leading-6 text-taupe">
              Set a new temporary password for{" "}
              <strong className="font-bold text-espresso">{resetTarget.name}</strong>. They will receive an
              email notification.
            </p>
            <PasswordInput
              value={resetPassword}
              onChange={setResetPassword}
              placeholder="New password"
              minLength={8}
              autoFocus
              required
              wrapperClassName="field mt-4 h-11"
              inputClassName="field-input"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary h-11 flex-1">
                Cancel
              </button>
              <button type="submit" disabled={actionBusy === resetTarget._id} className="btn-primary h-11 flex-1">
                {actionBusy === resetTarget._id ? "Sending..." : "Reset"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
