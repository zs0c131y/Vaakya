"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Info,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react"
import BrandMark from "@/components/BrandMark"
import Dialog from "@/components/Dialog"
import QuestionnaireResultExplanation from "@/components/QuestionnaireResultExplanation"
import QuestionnaireSeverityBadge from "@/components/QuestionnaireSeverityBadge"
import {
  ISAA_ANSWER_OPTIONS,
  ISAA_DOMAINS,
  ISAA_NOT_APPLICABLE_OPTION,
  ISAA_QUESTIONNAIRE_DETAILS,
  ISAA_QUESTIONS,
  ISAA_SEVERITY_GUIDANCE,
  createIsaaOutcome,
  formatIsaaPercent,
  isValidEmail,
  isaaAnswerLabel,
  isaaMessages,
  isaaSeverityLabel,
  isaaAnswerOrder,
  nextIsaaQuestionId,
  normalizePhoneNumber,
  type IsaaAnswer,
  type IsaaIntake,
} from "@/lib/isaa"

const KEY = "vaakya-isaa-prototype-v2"
const CONSENT_KEY = "vaakya-isaa-consent-v1"

type Saved = {
  id: string
  answers: Record<number, IsaaAnswer>
  // Question ids in the order they were answered. Optional because drafts saved before it
  // was tracked do not have it; isaaAnswerOrder fills the gap.
  answerOrder?: number[]
  intake: IsaaIntake
  consented: boolean
  createdAt: number
}

type IntakeStep = {
  key: keyof IsaaIntake
  title: string
  label: string
  helper: string
  kind: "choice" | "text" | "number"
  placeholder?: string
  options?: { value: string; label: string }[]
}

const intakeSteps: IntakeStep[] = [
  {
    key: "relationship",
    title: "Are you the child’s parent or caregiver?",
    label: "Your relationship to the child",
    helper: "So the clinician knows who these observations are from.",
    kind: "choice",
    options: [
      { value: "parent", label: "Parent" },
      { value: "caregiver", label: "Caregiver" },
    ],
  },
  {
    key: "name",
    title: "What is your name?",
    label: "Your full name",
    helper: "We'll only use this if the care team needs to reach you.",
    kind: "text",
    placeholder: "Enter your full name",
  },
  {
    key: "email",
    title: "What is your email address?",
    label: "Email address",
    helper: "We'll only use this if we need to reach you about your child's care.",
    kind: "text",
    placeholder: "name@example.com",
  },
  {
    key: "phone",
    title: "What is your phone number?",
    label: "Phone number",
    helper: "Include the country code if needed.",
    kind: "text",
    placeholder: "Enter a phone number",
  },
  {
    key: "ageYears",
    title: "How old is your child?",
    label: "Child’s age in completed years",
    helper: "Enter an age from 0 to 18 years.",
    kind: "number",
    placeholder: "Age in years",
  },
  {
    key: "gender",
    title: "What is your child’s gender?",
    label: "Child’s gender",
    helper: "Pick whichever fits best.",
    kind: "choice",
    options: [
      { value: "girl", label: "Girl" },
      { value: "boy", label: "Boy" },
      { value: "another", label: "Another identity" },
      { value: "prefer_not_to_say", label: "Prefer not to say" },
    ],
  },
]

const questionnaireStages = [
  { title: "Basic details", description: "A little context about you and your child" },
  { title: "Your observations", description: "Questions that follow your answers" },
  { title: "What to do next", description: "A short summary to take to a clinician" },
]

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

const empty = (): Saved => ({
  id: createId(),
  answers: {},
  answerOrder: [],
  intake: {},
  consented: false,
  createdAt: Date.now(),
})

function missingIntakeStep(intake: IsaaIntake) {
  return intakeSteps.find((step) => !intake[step.key]) || null
}

function validateIntake(step: IntakeStep, value: string) {
  if (!value.trim()) return "Please provide an answer to continue."
  if (step.key === "email" && !isValidEmail(value)) return "Enter a valid email address."
  if (step.key === "phone" && !normalizePhoneNumber(value)) {
    return "Enter a valid phone number, including the country code if needed."
  }
  if (
    step.key === "ageYears" &&
    (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 18)
  ) {
    return "Enter an age from 0 to 18 years."
  }
  return ""
}

function BrandHeader() {
  return (
    <header className="flex items-center justify-between gap-4">
      <Link href="/" aria-label="Vaakya home" className="inline-flex items-center gap-3">
        <BrandMark className="h-10 w-10" />
        <span className="font-display text-2xl leading-none text-espresso">Vaakya</span>
      </Link>
      <Link href="/" className="link-quiet inline-flex items-center gap-2 no-underline">
        <ArrowLeft size={15} />
        <span className="hidden sm:inline">Back to home</span>
        <span className="sm:hidden">Home</span>
      </Link>
    </header>
  )
}

function QuestionnaireSkeleton() {
  return (
    <main className="min-h-[100dvh] bg-oat px-4 py-5 sm:px-6 sm:py-8" aria-busy="true">
      <div className="mx-auto w-full max-w-5xl">
        <BrandHeader />
        <h1 className="sr-only">Caregiver questionnaire</h1>
        <p className="sr-only" role="status">Loading your questionnaire…</p>

        <div className="panel mt-6 overflow-hidden" aria-hidden="true">
          <div className="grid min-h-[620px] lg:grid-cols-[300px_minmax(0,1fr)]">
            <div className="bg-espresso p-6 sm:p-8">
              <div className="animate-pulse">
                <div className="h-3 w-32 rounded-full bg-white/[0.15]" />
                <div className="mt-7 h-9 w-4/5 rounded-xl bg-white/[0.15]" />
                <div className="mt-3 h-9 w-3/5 rounded-xl bg-white/[0.15]" />
                <div className="mt-6 h-3 w-full rounded-full bg-white/10" />
                <div className="mt-2 h-3 w-4/5 rounded-full bg-white/10" />
                <div className="mt-12 hidden space-y-6 lg:block">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-white/10" />
                      <div className="min-w-0 flex-1">
                        <div className="h-3 w-28 rounded-full bg-white/[0.15]" />
                        <div className="mt-2 h-2.5 w-full rounded-full bg-white/10" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-col">
              <div className="border-b border-line-faint bg-oat/70 px-5 py-5 sm:px-8">
                <div className="animate-pulse">
                  <div className="h-3 w-24 rounded-full bg-oat-dark" />
                  <div className="mt-3 h-1.5 w-full rounded-full bg-oat-deep" />
                </div>
              </div>
              <div className="flex-1 p-5 sm:p-8 lg:p-10">
                <div className="animate-pulse">
                  <div className="h-6 w-28 rounded-full bg-peach-light" />
                  <div className="mt-8 h-9 w-5/6 rounded-xl bg-oat-deep" />
                  <div className="mt-3 h-9 w-3/5 rounded-xl bg-oat-deep" />
                  <div className="mt-5 h-3 w-full rounded-full bg-oat-deep" />
                  <div className="mt-2 h-3 w-4/5 rounded-full bg-oat-deep" />
                  <div className="mt-10 h-12 w-full rounded-el bg-oat-deep" />
                  <div className="mt-3 h-12 w-full rounded-el bg-oat-deep" />
                </div>
              </div>
              <div className="border-t border-line-faint bg-oat/60 px-5 py-4 sm:px-8">
                <div className="h-3 w-44 animate-pulse rounded-full bg-oat-dark" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

function StageList({ currentStage }: { currentStage: number }) {
  return (
    <ol className="mt-10 hidden space-y-8 lg:block" aria-label="Questionnaire stages">
      {questionnaireStages.map((item, index) => {
        const stage = index + 1
        const complete = stage < currentStage
        const active = stage === currentStage

        return (
          <li
            key={item.title}
            className="flex items-start gap-3"
            aria-current={active ? "step" : undefined}
          >
            <span
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-extrabold transition ${
                complete
                  ? "border-sage bg-sage text-white"
                  : active
                    ? "border-peach bg-peach text-terra-deep"
                    : "border-white/[0.15] bg-white/[0.05] text-white/50"
              }`}
            >
              {complete ? <Check size={14} strokeWidth={3} /> : stage}
            </span>
            <span className="pt-0.5">
              <span className={`block text-sm font-extrabold ${active || complete ? "text-white" : "text-white/50"}`}>
                {item.title}
              </span>
              <span className={`mt-1.5 block text-xs leading-5 ${active ? "text-white/70" : "text-white/50"}`}>
                {item.description}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function ProgressHeader({
  stage,
  context,
}: {
  stage: number
  context: string
}) {
  return (
    <div className="border-b border-line-faint bg-oat/70 px-5 py-4 sm:px-8 sm:py-5">
      <div className="flex items-center justify-between gap-3 text-xs font-extrabold">
        <p className="text-espresso">Step {stage} of 3</p>
        <p className="text-taupe">{context}</p>
      </div>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-oat-dark"
        role="progressbar"
        aria-label="Questionnaire progress"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={stage}
        aria-valuetext={`Step ${stage} of 3: ${questionnaireStages[stage - 1].title}`}
      >
        <div
          className="h-full rounded-full bg-terra transition-[width] duration-300"
          style={{ width: `${(stage / 3) * 100}%` }}
        />
      </div>
    </div>
  )
}

function SaveStatus({
  saving,
  saved,
  error,
}: {
  saving: boolean
  saved: boolean
  error: string
}) {
  const message = saving
    ? "Saving your progress…"
    : saved
      ? "Your progress is saved."
      : "Your answers save automatically as you go."

  return (
    <div className="border-t border-line-faint bg-oat/60 px-5 py-3.5 sm:px-8">
      <div className="flex items-center gap-2 text-xs font-semibold text-taupe" role="status" aria-live="polite" aria-atomic="true">
        {saving ? (
          <LoaderCircle size={14} className="shrink-0 animate-spin text-terra" />
        ) : saved ? (
          <CheckCircle2 size={14} className="shrink-0 text-sage" />
        ) : (
          <ShieldCheck size={14} className="shrink-0 text-sage" />
        )}
        {message}
      </div>
      {error && (
        <p className="note-danger mt-3" role="alert">
          <AlertCircle size={16} className="mt-1 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}

export default function PrototypePage() {
  const [session, setSession] = useState<Saved>(empty)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState("")
  const [fieldError, setFieldError] = useState("")
  const [consent, setConsent] = useState(true)
  const [field, setField] = useState("")
  const headingRef = useRef<HTMLHeadingElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const outcome = useMemo(() => createIsaaOutcome(session.answers), [session.answers])
  const intakeStep = missingIntakeStep(session.intake)
  const question = intakeStep
    ? null
    : ISAA_QUESTIONS.find((item) => item.id === nextIsaaQuestionId(session.answers, session.answerOrder)) || null
  const intakeStepIndex = intakeStep ? intakeSteps.findIndex((step) => step.key === intakeStep.key) : intakeSteps.length
  const intakeCompletedCount = intakeSteps.filter((step) => session.intake[step.key]).length
  const answeredCount = Object.keys(session.answers).length
  const currentStage = intakeStep ? 1 : question ? 2 : 3
  const screenKey = intakeStep ? `intake-${intakeStep.key}` : question ? `question-${question.id}` : "result"
  const canGoBack = intakeCompletedCount > 0 || answeredCount > 0
  const progressContext = intakeStep
    ? `Detail ${intakeStepIndex + 1} of ${intakeSteps.length}`
    : question
      ? `Question ${answeredCount + 1}`
      : "Complete"

  useEffect(() => {
    try {
      // Drafts are kept in sessionStorage, not localStorage: they survive a
      // reload but are cleared when the tab closes, so caregiver contact
      // details are not left behind on a shared device. Remove any draft
      // saved by the previous localStorage-based version.
      localStorage.removeItem(KEY)
      const stored = sessionStorage.getItem(KEY)
      const savedSession = stored ? (JSON.parse(stored) as Saved) : null
      // Consent itself (unlike the draft answers) carries no personal detail,
      // so it is remembered in localStorage and does not need to be asked
      // again on a new tab or a restarted questionnaire.
      const previouslyConsented = localStorage.getItem(CONSENT_KEY) === "accepted"
      const next = savedSession?.id ? savedSession : empty()
      if (previouslyConsented && !next.consented) next.consented = true
      setSession(next)
      setConsent(!next.consented)
    } catch {
      setSession(empty())
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      sessionStorage.setItem(KEY, JSON.stringify(session))
    } catch {
      // Storage can be unavailable (private browsing); the questionnaire still works.
    }
  }, [ready, session])

  useEffect(() => {
    setField("")
    setFieldError("")
  }, [intakeStep?.key])

  useEffect(() => {
    if (!ready || consent) return

    const frame = requestAnimationFrame(() => {
      if (intakeStep && intakeStep.kind !== "choice") {
        inputRef.current?.focus()
      } else {
        headingRef.current?.focus()
      }
    })

    return () => cancelAnimationFrame(frame)
  }, [consent, intakeStep, ready, screenKey])

  async function save(next: Saved) {
    if (!next.consented) return

    setSaving(true)
    setSaved(false)
    setError("")

    try {
      const nextOutcome = createIsaaOutcome(next.answers)
      const response = await fetch("/api/chats/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat: {
            id: next.id,
            title: "ISAA screening questionnaire",
            createdAt: next.createdAt,
            sessionType: "isaa_questionnaire",
            messages: isaaMessages(next.answers, next.intake),
            isaa: {
              schemaVersion: "vaakya.isaa.v4",
              intake: next.intake,
              answers: next.answers,
              outcome: nextOutcome,
              completedAt: nextOutcome.completed ? new Date().toISOString() : null,
            },
          },
        }),
      })

      if (!response.ok) throw new Error()
      setSaved(true)
    } catch {
      setError("We could not save your answers just now. Please try again shortly.")
    } finally {
      setSaving(false)
    }
  }

  async function accept() {
    if (saving) return

    setSaving(true)
    setSaved(false)
    setError("")

    try {
      const response = await fetch("/api/consent", { method: "POST" })
      if (!response.ok) throw new Error()
    } catch {
      setError("Consent could not be recorded. Please try again.")
      setSaving(false)
      return
    }

    try {
      localStorage.setItem(CONSENT_KEY, "accepted")
    } catch {
      // Storage can be unavailable (private browsing); consent still applies for this tab.
    }

    const next = { ...session, consented: true }
    setSession(next)
    setConsent(false)
    await save(next)
  }

  function updateIntake(value: string) {
    if (!intakeStep) return

    const problem = validateIntake(intakeStep, value)
    setFieldError(problem)
    if (problem) return

    const typed =
      intakeStep.key === "ageYears"
        ? Number(value)
        : intakeStep.key === "email"
          ? value.trim().toLowerCase()
          : intakeStep.key === "phone"
            ? normalizePhoneNumber(value) || ""
            : value.trim()
    const next = {
      ...session,
      intake: { ...session.intake, [intakeStep.key]: typed },
    }
    setSession(next)
    void save(next)
  }

  function answer(value: IsaaAnswer) {
    if (!question) return

    const next = {
      ...session,
      answers: { ...session.answers, [question.id]: value },
      answerOrder: [...isaaAnswerOrder(session.answers, session.answerOrder).filter((id) => id !== question.id), question.id],
    }
    setSession(next)
    void save(next)
  }

  function back() {
    if (!intakeStep) {
      // Undo the answer given most recently, not the highest-numbered question.
      const order = isaaAnswerOrder(session.answers, session.answerOrder)
      const last = order.at(-1)
      if (last !== undefined) {
        const answers = { ...session.answers }
        delete answers[last]
        const next = { ...session, answers, answerOrder: order.slice(0, -1) }
        setSession(next)
        void save(next)
        return
      }
    }

    const lastIntake = intakeSteps.filter((step) => session.intake[step.key]).at(-1)
    if (lastIntake) {
      const intake = { ...session.intake }
      delete intake[lastIntake.key]
      const next = { ...session, intake }
      setSession(next)
      void save(next)
    }
  }

  function restart() {
    const next = { ...empty(), consented: session.consented }
    setSession(next)
    void save(next)
  }

  if (!ready) return <QuestionnaireSkeleton />

  const resultGuidance = outcome.severityLevel ? ISAA_SEVERITY_GUIDANCE[outcome.severityLevel] : null
  const formattedPercentScore = formatIsaaPercent(outcome.percentScore)
  const resultScoreCopy = outcome.urgent
    ? `Your answers add up to ${outcome.totalScore} out of ${outcome.maxScore} points (${formattedPercentScore}). The result is Urgent because you reported a loss of speech, self-injury, or another safety concern; that specific flag takes priority over the percentage.`
    : `Your answers add up to ${outcome.totalScore} out of ${outcome.maxScore} points (${formattedPercentScore}). This places the questionnaire in the ${isaaSeverityLabel(outcome.severityLevel).toLowerCase()} concern range.`
  const resultTone =
    outcome.severityLevel === "urgent" || outcome.severityLevel === "high"
      ? "border-crimson/25 bg-crimson-wash"
      : outcome.severityLevel === "moderate"
        ? "border-terra/20 bg-peach-light"
        : "border-sage/25 bg-sage-wash"

  return (
    <main className="min-h-[100dvh] bg-oat px-4 py-5 text-ink-body sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-5xl">
        <BrandHeader />

        <section className="panel mt-6 overflow-hidden" aria-busy={saving}>
          <div className="grid lg:min-h-[680px] lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="flex flex-col bg-espresso px-5 py-6 sm:px-8 sm:py-8 lg:p-8">
              <div>
                <p className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-peach">
                  <ClipboardList size={14} />
                  Caregiver questionnaire
                </p>
                <h1 className="mt-5 font-display text-3xl leading-tight text-white sm:text-[2.15rem]">
                  Tell us about your child
                </h1>
                <p className="mt-4 max-w-md text-sm leading-6 text-white/70">
                  Share what you have noticed in everyday life. Your answers help organize concerns for a care professional.
                </p>
                <p className="mt-4 inline-flex rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white/80">
                  Research preview
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-white/75">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5">
                    <Clock3 size={13} aria-hidden="true" />
                    {ISAA_QUESTIONNAIRE_DETAILS.duration}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5">
                    Adaptive questions
                  </span>
                </div>
              </div>

              <StageList currentStage={currentStage} />

              <div className="mt-8 rounded-el border border-white/10 bg-white/[0.05] p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-white">
                  <ShieldCheck size={15} className="text-peach" />
                  Your information is handled carefully
                </p>
                <p className="mt-2 text-xs leading-5 text-white/60">
                  Direct contact details are removed before information is used for research.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col bg-card">
              <ProgressHeader stage={currentStage} context={progressContext} />

              <div className="flex-1 p-5 sm:p-8 lg:p-10">
                {intakeStep ? (
                  <section key={screenKey} className="fade-up mx-auto max-w-2xl" aria-labelledby="current-step-heading">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="stamp stamp-terra">Getting started</span>
                      <span className="text-xs font-bold text-taupe">
                        {intakeStepIndex + 1} of {intakeSteps.length} details
                      </span>
                    </div>
                    <h2
                      ref={headingRef}
                      id="current-step-heading"
                      tabIndex={-1}
                      className="mt-7 font-display text-2xl leading-snug text-espresso outline-none sm:text-3xl"
                    >
                      {intakeStep.title}
                    </h2>
                    <p id="current-step-helper" className="mt-3 text-sm leading-6 text-taupe">
                      {intakeStep.helper}
                    </p>

                    {intakeStep.kind === "choice" ? (
                      <fieldset className="mt-8" aria-describedby="current-step-helper">
                        <legend className="field-label">{intakeStep.label}</legend>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          {intakeStep.options?.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => updateIntake(option.value)}
                              disabled={saving}
                              className="group flex min-h-12 items-center justify-between gap-4 rounded-el border border-line bg-card px-4 py-3 text-left transition hover:border-terra/50 hover:bg-peach-light disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <span className="font-extrabold text-espresso">{option.label}</span>
                              <ChevronRight size={16} className="shrink-0 text-taupe-light transition group-hover:translate-x-0.5 group-hover:text-terra" />
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    ) : (
                      <form
                        className="mt-8"
                        noValidate
                        onSubmit={(event) => {
                          event.preventDefault()
                          updateIntake(field)
                        }}
                      >
                        <label htmlFor={`intake-${intakeStep.key}`} className="field-label">
                          {intakeStep.label}
                        </label>
                        <span className={`field ${fieldError ? "!border-crimson" : ""}`}>
                          <input
                            ref={inputRef}
                            id={`intake-${intakeStep.key}`}
                            type={
                              intakeStep.kind === "number"
                                ? "number"
                                : intakeStep.key === "email"
                                  ? "email"
                                  : intakeStep.key === "phone"
                                    ? "tel"
                                    : "text"
                            }
                            inputMode={intakeStep.key === "phone" ? "tel" : undefined}
                            autoComplete={
                              intakeStep.key === "name"
                                ? "name"
                                : intakeStep.key === "email"
                                  ? "email"
                                  : intakeStep.key === "phone"
                                    ? "tel"
                                    : undefined
                            }
                            min={intakeStep.kind === "number" ? 0 : undefined}
                            max={intakeStep.kind === "number" ? 18 : undefined}
                            step={intakeStep.kind === "number" ? 1 : undefined}
                            value={field}
                            onChange={(event) => {
                              setField(event.target.value)
                              if (fieldError) setFieldError("")
                            }}
                            aria-invalid={Boolean(fieldError)}
                            aria-describedby={fieldError ? "current-step-helper intake-field-error" : "current-step-helper"}
                            className="field-input"
                            placeholder={intakeStep.placeholder}
                          />
                        </span>
                        {fieldError && (
                          <p id="intake-field-error" className="note-danger mt-3" role="alert">
                            <AlertCircle size={16} className="mt-1 shrink-0" />
                            <span>{fieldError}</span>
                          </p>
                        )}
                        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={back}
                            className="btn-secondary w-full sm:w-auto"
                            disabled={saving || !canGoBack}
                          >
                            <ChevronLeft size={15} />
                            Previous
                          </button>
                          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={saving}>
                            Continue
                            <ChevronRight size={15} />
                          </button>
                        </div>
                      </form>
                    )}

                    {intakeStep.kind === "choice" && (
                      <button
                        type="button"
                        onClick={back}
                        className="btn-secondary mt-7 w-full sm:w-auto"
                        disabled={saving || !canGoBack}
                      >
                        <ChevronLeft size={15} />
                        Previous
                      </button>
                    )}
                  </section>
                ) : question ? (
                  <section key={screenKey} className="fade-up mx-auto max-w-2xl" aria-labelledby="current-step-heading">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="stamp stamp-terra">{ISAA_DOMAINS[question.domain]}</span>
                      <span className="text-xs font-bold text-taupe">
                        {answeredCount === 0 ? "First observation" : `${answeredCount} answered`}
                      </span>
                    </div>
                    <h2
                      ref={headingRef}
                      id="current-step-heading"
                      tabIndex={-1}
                      className="mt-7 font-display text-2xl leading-snug text-espresso outline-none sm:text-3xl"
                    >
                      {question.prompt}
                    </h2>
                    <p id="question-helper" className="mt-3 text-sm leading-6 text-taupe">
                      {question.helper}
                    </p>

                    <fieldset className="mt-8" aria-labelledby="current-step-heading" aria-describedby="question-helper">
                      <legend className="field-label">How often do you notice this?</legend>
                      <div className="mt-3 grid gap-3">
                        {ISAA_ANSWER_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => answer(option.value)}
                            disabled={saving}
                            className="group flex min-h-14 flex-col items-start gap-1 rounded-el border border-line bg-card px-4 py-3 text-left transition hover:border-terra/50 hover:bg-peach-light disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
                          >
                            <span className="font-extrabold text-espresso">{option.label}</span>
                            <span className="flex items-center gap-2 text-xs font-semibold text-taupe">
                              {option.detail}
                              <ChevronRight size={15} className="hidden shrink-0 transition group-hover:translate-x-0.5 group-hover:text-terra sm:block" />
                            </span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => answer(ISAA_NOT_APPLICABLE_OPTION.value)}
                        disabled={saving}
                        className="group mt-3 flex min-h-12 w-full flex-col items-start gap-1 rounded-el border border-dashed border-line bg-transparent px-4 py-3 text-left transition hover:border-taupe hover:bg-oat disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
                      >
                        <span className="font-bold text-taupe-dark">{ISAA_NOT_APPLICABLE_OPTION.label}</span>
                        <span className="flex items-center gap-2 text-xs font-semibold text-taupe-light">
                          {ISAA_NOT_APPLICABLE_OPTION.detail}
                          <ChevronRight size={15} className="hidden shrink-0 transition group-hover:translate-x-0.5 sm:block" />
                        </span>
                      </button>
                    </fieldset>

                    <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <button type="button" onClick={back} disabled={saving} className="btn-secondary w-full sm:w-auto">
                        <ChevronLeft size={15} />
                        Previous
                      </button>
                      <p className="max-w-xs text-center text-xs leading-5 text-taupe sm:text-right">
                        The questions adapt to your answers, so we ask only what helps us understand more.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section key={screenKey} className="fade-up mx-auto max-w-2xl" aria-labelledby="current-step-heading">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="stamp stamp-ok">Questionnaire complete</span>
                      <QuestionnaireSeverityBadge level={outcome.severityLevel} prefix="Concern level" />
                    </div>
                    <div className={`mt-5 rounded-card border p-5 sm:p-6 ${resultTone}`}>
                      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.1em] text-espresso">
                        {outcome.severityLevel === "urgent" || outcome.severityLevel === "high" ? (
                          <AlertTriangle size={17} className="shrink-0 text-crimson" />
                        ) : outcome.severityLevel === "moderate" ? (
                          <Info size={17} className="shrink-0 text-terra" />
                        ) : (
                          <CheckCircle2 size={17} className="shrink-0 text-sage" />
                        )}
                        Your next step
                      </p>
                      <h2
                        ref={headingRef}
                        id="current-step-heading"
                        tabIndex={-1}
                        className="mt-3 font-display text-2xl leading-snug text-espresso outline-none sm:text-3xl"
                      >
                        {resultGuidance?.title || "Your questionnaire summary"}
                      </h2>
                      <p className="mt-3 text-sm leading-6 text-taupe-dark">{resultGuidance?.summary}</p>
                      <div className="mt-4 rounded-el border border-line-faint bg-card/70 px-4 py-3">
                        <p className="text-xs leading-5 text-taupe-dark">{resultScoreCopy}</p>
                      </div>
                    </div>

                    <QuestionnaireResultExplanation outcome={outcome} />

                    <div className="mt-7 border-t border-line-faint pt-7">
                      <h3 className="font-sans text-base font-extrabold text-espresso">What stood out in your answers</h3>
                      <p className="mt-2 text-sm leading-6 text-taupe">
                        These are the patterns behind your result, based on the items you answered Frequently, Mostly, or Almost always. Use them as conversation starters, not conclusions about your child.
                      </p>

                      {outcome.evidence.length ? (
                        <div className="mt-5 grid gap-3">
                          {outcome.evidence.map((entry) => (
                            <div key={entry.domain} className="rounded-el border border-line-faint bg-oat p-4">
                              <p className="text-sm font-extrabold text-espresso">{entry.label}</p>
                              <ul className="mt-3 space-y-2.5 text-sm leading-5 text-taupe-dark">
                                {entry.items.slice(0, 3).map((item) => {
                                  const questionItem = ISAA_QUESTIONS.find((candidate) => candidate.prompt === item)
                                  const answerLabel = questionItem ? isaaAnswerLabel(session.answers[questionItem.id]) : "Reported often"
                                  return (
                                    <li key={item} className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                                      <span className="stamp shrink-0">{answerLabel}</span>
                                      <span>{questionItem?.reason ?? item}</span>
                                    </li>
                                  )
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 rounded-el border border-line-faint bg-oat px-4 py-3 text-sm leading-6 text-taupe">
                          None of the listed patterns were reported frequently enough to appear in this section.
                        </p>
                      )}
                    </div>

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                      <button type="button" onClick={restart} className="btn-primary w-full sm:w-auto" disabled={saving}>
                        Start a new questionnaire
                      </button>
                      <Link href="/" className="btn-secondary w-full sm:w-auto">
                        <ArrowLeft size={15} />
                        Back to home
                      </Link>
                    </div>
                  </section>
                )}
              </div>

              <SaveStatus saving={saving} saved={saved} error={consent ? "" : error} />
            </div>
          </div>
        </section>

        <p className="mx-auto mt-5 flex max-w-2xl items-start justify-center gap-2 text-center text-xs leading-5 text-taupe">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-sage" />
          Vaakya is a research preview, so this assessment may be inaccurate. Please have a clinician confirm it.
        </p>
      </div>

      <Dialog
        open={consent}
        onClose={() => undefined}
        labelledBy="consent-title"
        describedBy="consent-description"
        panelClassName="max-w-lg overflow-hidden"
        closeOnBackdrop={false}
      >
        <div className="p-6 sm:p-7">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-peach-light text-terra-deep">
            <ShieldCheck size={19} />
          </span>
          <p className="eyebrow mt-5">Before you begin</p>
          <h2 id="consent-title" className="mt-3 font-display text-2xl text-espresso sm:text-[1.75rem]">
            Review how your information is used
          </h2>
          <p id="consent-description" className="mt-3 text-sm leading-6 text-taupe-dark">
            With your permission, we will securely save the contact details and responses you share so a qualified care professional can review them if needed. Direct contact details are removed before information is used for research.
          </p>
          <div className="mt-5 rounded-el border border-sage/20 bg-sage-wash px-4 py-3 text-sm leading-6 text-ink-body">
            This questionnaire gives you an assessment. Vaakya is a research preview, so it may be inaccurate, and a clinician should confirm it.
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-el border border-line-faint bg-oat px-4 py-3">
              <p className="flex items-center gap-2 text-xs font-extrabold text-espresso">
                <Clock3 size={15} className="text-terra" aria-hidden="true" />
                {ISAA_QUESTIONNAIRE_DETAILS.duration}
              </p>
              <p className="mt-1 text-xs leading-5 text-taupe">{ISAA_QUESTIONNAIRE_DETAILS.format}</p>
            </div>
            <div className="rounded-el border border-line-faint bg-oat px-4 py-3">
              <p className="text-xs font-extrabold text-espresso">Answer from everyday life</p>
              <p className="mt-1 text-xs leading-5 text-taupe">{ISAA_QUESTIONNAIRE_DETAILS.observation}</p>
            </div>
          </div>
          <div className="note-warn mt-3 flex items-start gap-2.5">
            <AlertTriangle size={16} className="mt-1 shrink-0 text-terra-deep" />
            <span>Vaakya is not an emergency service. If a child may be in danger, call your local emergency number now.</span>
          </div>
          {error && (
            <p className="note-danger mt-3" role="alert">
              <AlertCircle size={16} className="mt-1 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Link href="/" className="btn-secondary w-full sm:w-auto">
              <ArrowLeft size={15} />
              Back to home
            </Link>
            <button
              type="button"
              data-autofocus
              onClick={accept}
              className="btn-primary w-full sm:w-auto"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Recording permission…
                </>
              ) : (
                <>
                  Agree and continue
                  <ChevronRight size={15} />
                </>
              )}
            </button>
          </div>
        </div>
      </Dialog>
    </main>
  )
}
