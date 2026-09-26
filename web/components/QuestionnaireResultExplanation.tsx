import { Check, ChevronDown, HeartHandshake, House, RefreshCw, Stethoscope } from "lucide-react"
import {
  ISAA_ANSWER_OPTIONS,
  ISAA_NOT_APPLICABLE_OPTION,
  ISAA_SCORE_LEVELS,
  ISAA_SEVERITY_GUIDANCE,
  formatIsaaPercent,
  type IsaaOutcome,
  type IsaaSeverityLevel,
} from "@/lib/isaa"

const LEVEL_CARD_TONES: Record<Exclude<IsaaSeverityLevel, "urgent">, string> = {
  low: "border-sage/25 bg-sage-wash",
  moderate: "border-terra/20 bg-peach-light",
  high: "border-crimson/25 bg-crimson-wash",
}

function scoreLevel(percentScore: number) {
  return [...ISAA_SCORE_LEVELS].reverse().find((level) => percentScore >= level.minimum)?.level ?? "low"
}

export default function QuestionnaireResultExplanation({ outcome }: { outcome: IsaaOutcome }) {
  if (!outcome.severityLevel) return null

  const guidance = ISAA_SEVERITY_GUIDANCE[outcome.severityLevel]
  const currentScoreLevel = scoreLevel(outcome.percentScore)
  const scoredAnswerCount = outcome.maxScore / 5

  return (
    <>
      <section className="mt-7 border-t border-line-faint pt-7" aria-labelledby="support-heading">
        <h3 id="support-heading" className="font-sans text-base font-extrabold text-espresso">
          What can help from here
        </h3>
        <p className="mt-2 text-sm leading-6 text-taupe">
          This is a guide for the next conversation, not a label for your child. Start with the steps that fit your family.
        </p>

        <div className="mt-4 grid gap-3">
          <article className="rounded-el border border-line-faint bg-oat p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-card text-terra-deep">
                <House size={17} aria-hidden="true" />
              </span>
              <div>
                <h4 className="text-sm font-extrabold text-espresso">What you can do at home</h4>
                <p className="mt-1.5 text-sm leading-6 text-taupe-dark">{guidance.homeSupport}</p>
              </div>
            </div>
          </article>

          <article className="rounded-el border border-line-faint bg-oat p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-card text-terra-deep">
                <Stethoscope size={17} aria-hidden="true" />
              </span>
              <div>
                <h4 className="text-sm font-extrabold text-espresso">When to speak with a professional</h4>
                <p className="mt-1.5 text-sm leading-6 text-taupe-dark">{guidance.professionalSupport}</p>
              </div>
            </div>
          </article>

          <article className="rounded-el border border-line-faint bg-oat p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-card text-terra-deep">
                <RefreshCw size={17} aria-hidden="true" />
              </span>
              <div>
                <h4 className="text-sm font-extrabold text-espresso">When to repeat the questionnaire</h4>
                <p className="mt-1.5 text-sm leading-6 text-taupe-dark">{guidance.repeatGuidance}</p>
              </div>
            </div>
          </article>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-el border border-sage/20 bg-sage-wash px-4 py-3">
          <HeartHandshake size={17} className="mt-0.5 shrink-0 text-sage" aria-hidden="true" />
          <p className="text-xs leading-5 text-taupe-dark">
            Autism is not something a child needs to be “fixed” or cured. When support is needed, practical strategies and appropriate therapies can help children build skills, participate more comfortably in daily life, and communicate their needs.
          </p>
        </div>
      </section>

      <section className="mt-7 border-t border-line-faint pt-7" aria-labelledby="score-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="score-heading" className="font-sans text-base font-extrabold text-espresso">
            How to read the score
          </h3>
          <p className="text-xs font-bold text-taupe">
            {outcome.totalScore}/{outcome.maxScore} points · {formatIsaaPercent(outcome.percentScore)}
          </p>
        </div>
        <p className="mt-2 text-sm leading-6 text-taupe">
          Your percentage is the points from your answers divided by the highest possible points for the {scoredAnswerCount} scored {scoredAnswerCount === 1 ? "question" : "questions"} you answered.
        </p>

        <div
          className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-oat"
          role="progressbar"
          aria-label="Questionnaire score"
          aria-valuenow={outcome.percentScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${formatIsaaPercent(outcome.percentScore)}, ${outcome.severityLevel} concern level`}
        >
          <div
            className={`h-full rounded-full ${
              outcome.severityLevel === "low"
                ? "bg-sage"
                : outcome.severityLevel === "moderate"
                  ? "bg-terra"
                  : "bg-crimson"
            }`}
            style={{ width: `${Math.min(100, outcome.percentScore)}%` }}
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3" aria-label="Questionnaire score ranges">
          {ISAA_SCORE_LEVELS.map((level) => {
            const current = currentScoreLevel === level.level
            return (
              <article
                key={level.level}
                className={`rounded-el border p-3 ${
                  current ? LEVEL_CARD_TONES[level.level] : "border-line-faint bg-card"
                }`}
                aria-current={current ? "true" : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-espresso">{level.label}</p>
                  {current && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-espresso">
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                      Your range
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-bold text-taupe">{level.range}</p>
                <p className="mt-2 text-xs leading-5 text-taupe-dark">{level.meaning}</p>
              </article>
            )
          })}
        </div>

        <div className="mt-3 rounded-el border border-crimson/20 bg-crimson-wash px-4 py-3">
          <p className="text-xs font-extrabold text-crimson">When the result becomes Urgent</p>
          <p className="mt-1 text-xs leading-5 text-taupe-dark">
            A frequent report of lost words or speech, self-injury, or another safety concern changes the result to Urgent regardless of the percentage. That flag is about prompt follow-up.
          </p>
        </div>

        <details className="group mt-4 rounded-el border border-line-faint bg-oat p-4" open>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-extrabold text-espresso marker:hidden">
            <span>How each answer adds points</span>
            <ChevronDown size={16} className="shrink-0 text-taupe transition group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="mt-2 text-xs leading-5 text-taupe">
            Higher numbers mean the pattern was noticed more often. They do not mean the behaviour is “bad.”
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ISAA_ANSWER_OPTIONS.map((option) => (
              <span key={option.value} className="stamp">
                {option.label} · {option.value}
              </span>
            ))}
            <span className="stamp">{ISAA_NOT_APPLICABLE_OPTION.label} · not scored</span>
          </div>
          <p className="mt-3 text-xs leading-5 text-taupe-dark">
            Because the questionnaire adapts, two sessions may ask different questions and have different maximum totals. Compare the percentage, concern level, and patterns that stood out—not the raw total alone.
          </p>
        </details>

        <div className="mt-6 grid gap-4">
          {outcome.domainScores
            .filter((entry) => entry.answeredCount > 0)
            .map((entry) => (
              <div key={entry.domain}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-extrabold text-espresso">{entry.label}</span>
                  <span className="text-xs font-bold text-taupe">
                    {entry.score}/{entry.maxScore} · {formatIsaaPercent(entry.percent)}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-oat"
                  role="progressbar"
                  aria-label={`${entry.label} score`}
                  aria-valuenow={entry.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuetext={`${entry.score} of ${entry.maxScore} points, ${formatIsaaPercent(entry.percent)}`}
                >
                  <div
                    className="h-full rounded-full bg-terra"
                    style={{ width: `${Math.min(100, entry.percent)}%` }}
                  />
                </div>
              </div>
            ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-taupe">
          Area scores show where patterns appeared more often. They show which areas contributed most to the result. They do not measure your child&apos;s abilities. Vaakya is a research preview, so this assessment may be inaccurate and a clinician should confirm it.
        </p>
      </section>
    </>
  )
}
