"use client"

import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2, KeyRound, MonitorSmartphone, Palette, Save, ShieldCheck, UserRound } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"
import SessionsPanel from "@/components/SessionsPanel"
import AvatarColorPicker from "@/components/AvatarColorPicker"
import Tabs from "@/components/Tabs"
import { avatarColorStyle, type AvatarColorId } from "@/lib/avatar-colors"

type AccountSettingsFormProps = {
  name: string
  email: string
  phone?: string
  role: "clinician" | "researcher" | "admin"
  avatarColor?: string
  lastLoginAt?: string
  passwordChangedAt?: string
}

function formatDate(value?: string) {
  if (!value) return "Not recorded"
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

function roleLabel(role: AccountSettingsFormProps["role"]) {
  return role === "admin" ? "Administrator" : role === "researcher" ? "Researcher" : "Clinician"
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
}

export default function AccountSettingsForm({ name: initialName, email: initialEmail, phone, role, avatarColor: initialAvatarColor, lastLoginAt, passwordChangedAt }: AccountSettingsFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [savedName, setSavedName] = useState(initialName)
  const [savedEmail, setSavedEmail] = useState(initialEmail)
  const [phoneNumber, setPhoneNumber] = useState(phone || "")
  const [savedPhoneNumber, setSavedPhoneNumber] = useState(phone || "")
  const [avatarColor, setAvatarColor] = useState(initialAvatarColor)
  const [savingAvatarColor, setSavingAvatarColor] = useState(false)
  const canEditPhone = role === "admin"
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [profileError, setProfileError] = useState("")
  const [passwordError, setPasswordError] = useState("")
  const [profileSuccess, setProfileSuccess] = useState("")
  const [passwordSuccess, setPasswordSuccess] = useState("")
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileError("")
    setProfileSuccess("")
    setSavingProfile(true)
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, ...(canEditPhone ? { phone: phoneNumber } : {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Profile could not be updated.")
      setName(data.name)
      setEmail(data.email)
      setSavedName(data.name)
      setSavedEmail(data.email)
      if (canEditPhone) {
        setPhoneNumber(data.phone || "")
        setSavedPhoneNumber(data.phone || "")
      }
      setProfileSuccess("Profile updated.")
      router.refresh()
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Profile could not be updated.")
    } finally {
      setSavingProfile(false)
    }
  }

  const saveAvatarColor = async (id: AvatarColorId) => {
    const previous = avatarColor
    setAvatarColor(id)
    setSavingAvatarColor(true)
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: savedName, email: savedEmail, ...(canEditPhone ? { phone: savedPhoneNumber } : {}), avatarColor: id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Avatar color could not be updated.")
      setAvatarColor(data.avatarColor)
      router.refresh()
    } catch {
      setAvatarColor(previous)
    } finally {
      setSavingAvatarColor(false)
    }
  }

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError("")
    setPasswordSuccess("")
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      setPasswordError("Use at least 8 characters, including an uppercase letter, a number, and a special character.")
      return
    }
    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.")
      return
    }

    setSavingPassword(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Password could not be changed.")
      setCurrentPassword("")
      setPassword("")
      setConfirmPassword("")
      setPasswordSuccess("Password updated. Other signed-in sessions have been ended.")
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Password could not be changed.")
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-5 border-b border-line-faint bg-card px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-7">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full border-4 border-peach-light text-xl font-extrabold" style={avatarColorStyle(avatarColor)}>
              {initials(savedName)}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terra-deep">Account profile</p>
              <h2 className="mt-1 truncate font-display text-[1.8rem] leading-tight text-espresso sm:text-[2rem]">{savedName}</h2>
              <p className="mt-1.5 truncate text-sm text-taupe-dark">{savedEmail}</p>
            </div>
          </div>
          <span className="stamp stamp-terra w-fit">{roleLabel(role)}</span>
        </div>
      </section>

      <Tabs
        tabs={[
          {
            key: "profile",
            label: "Profile",
            icon: UserRound,
            content: (
              <div className="space-y-5">
                <section className="panel p-5 sm:p-7">
                  <div className="border-b border-line-faint pb-5">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-espresso"><Palette size={17} className="text-terra" />Avatar color</div>
                    <p className="mt-1.5 text-sm text-taupe">Personalize the initials avatar shown across your workspace.</p>
                  </div>
                  <div className="mt-4"><AvatarColorPicker value={avatarColor} onChange={saveAvatarColor} disabled={savingAvatarColor} /></div>
                </section>

                <section className="panel p-5 sm:p-7">
                  <form onSubmit={saveProfile} className="space-y-6">
                    <div className="border-b border-line-faint pb-5">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-espresso">
                        <UserRound size={17} className="text-terra" />
                        Personal details
                      </div>
                      <p className="mt-1.5 text-sm text-taupe">Keep your identity and contact information up to date.</p>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="block">
                        <span className="field-label">Full name</span>
                        <span className="field">
                          <input
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            className="field-input"
                            autoComplete="name"
                            minLength={2}
                            maxLength={100}
                            required
                          />
                        </span>
                      </label>
                      <label className="block">
                        <span className="field-label">Email address</span>
                        <span className="field">
                          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field-input" autoComplete="email" required />
                        </span>
                      </label>
                    </div>
                    <label className="block"><span className="field-label">Phone number</span><span className="field"><input type="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} className="field-input disabled:cursor-not-allowed disabled:opacity-60" autoComplete="tel" placeholder={canEditPhone ? "Optional" : "Not set"} disabled={!canEditPhone} /></span><span className="mt-1.5 block text-xs leading-5 text-taupe">{canEditPhone ? "Clear this field and save changes to remove the phone number." : "Contact your administrator to change your phone number."}</span></label>
                    {profileError && <p className="note-danger" role="alert"><AlertCircle size={16} className="mt-0.5 shrink-0" />{profileError}</p>}
                    {profileSuccess && <p className="note-ok" role="status"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--sage)]" />{profileSuccess}</p>}
                    <div className="flex justify-end border-t border-line-faint pt-5">
                      <button type="submit" disabled={savingProfile || (name.trim() === savedName && email.trim().toLowerCase() === savedEmail && (!canEditPhone || phoneNumber === savedPhoneNumber))} className="btn-primary disabled:opacity-60">
                        <Save size={16} />
                        {savingProfile ? "Saving..." : "Save changes"}
                      </button>
                    </div>
                  </form>
                </section>

                <section className="panel overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-line-faint px-5 py-4 text-sm font-extrabold text-espresso sm:px-7"><ShieldCheck size={17} className="text-terra" />Account access</div>
                  <dl className="grid divide-y divide-line-faint px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-7">
                    <div className="py-4 sm:pr-6"><dt className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">Role</dt><dd className="mt-1 text-sm font-bold text-espresso">{roleLabel(role)}</dd></div>
                    <div className="py-4 sm:px-6"><dt className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">Last sign-in</dt><dd className="mt-1 text-sm font-bold text-espresso">{formatDate(lastLoginAt)}</dd></div>
                    <div className="py-4 sm:pl-6"><dt className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">Password last changed</dt><dd className="mt-1 text-sm font-bold text-espresso">{formatDate(passwordChangedAt)}</dd></div>
                  </dl>
                </section>
              </div>
            ),
          },
          {
            key: "security",
            label: "Security",
            icon: KeyRound,
            content: (
              <section className="panel p-5 sm:p-7">
                <div className="border-b border-line-faint pb-5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-espresso">
                    <KeyRound size={17} className="text-terra" />
                    Password and security
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-taupe">Use a unique password to protect your account. Changing it signs out your other active sessions.</p>
                </div>
                <form onSubmit={changePassword} className="mt-5 space-y-4">
                  <label className="block"><span className="field-label">Current password</span><PasswordInput value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" required wrapperClassName="field" inputClassName="field-input" /></label>
                  <label className="block"><span className="field-label">New password</span><PasswordInput value={password} onChange={setPassword} autoComplete="new-password" minLength={8} required wrapperClassName="field" inputClassName="field-input" /><span className="mt-1 block text-xs leading-5 text-taupe">At least 8 characters, with an uppercase letter, number, and special character.</span></label>
                  <label className="block"><span className="field-label">Confirm new password</span><PasswordInput value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" minLength={8} required wrapperClassName="field" inputClassName="field-input" /></label>
                  {passwordError && <p className="note-danger" role="alert"><AlertCircle size={16} className="mt-0.5 shrink-0" />{passwordError}</p>}
                  {passwordSuccess && <p className="note-ok" role="status"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--sage)]" />{passwordSuccess}</p>}
                  <div className="flex justify-end border-t border-line-faint pt-5"><button type="submit" disabled={savingPassword} className="btn-secondary disabled:opacity-60"><KeyRound size={16} />{savingPassword ? "Updating..." : "Update password"}</button></div>
                </form>
              </section>
            ),
          },
          {
            key: "sessions",
            label: "Sessions",
            icon: MonitorSmartphone,
            content: (
              <section className="panel p-5 sm:p-7">
                <SessionsPanel endpoint="/api/auth/sessions" label={roleLabel(role).toLowerCase()} />
              </section>
            ),
          },
        ]}
      />
    </div>
  )
}
