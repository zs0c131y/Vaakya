export type IsaaDomain = "social" | "emotional" | "communication" | "behaviour" | "sensory" | "cognitive"
export type IsaaAnswer = 0 | 1 | 2 | 3 | 4 | 5
export type IsaaQuestion = { id: number; domain: IsaaDomain; prompt: string; helper: string; reason: string }

export const ISAA_DOMAINS: Record<IsaaDomain, string> = {
  social: "Social relationship and reciprocity", emotional: "Emotional responsiveness", communication: "Speech, language and communication", behaviour: "Behaviour patterns", sensory: "Sensory aspects", cognitive: "Cognitive component",
}

const raw: [IsaaDomain, string, string, string][] = [
  ["social","Does your child avoid or have difficulty maintaining eye contact?","Consider everyday interaction in a way that is meaningful for your child's age.","Avoids or has difficulty maintaining eye contact"],
  ["social","Does your child rarely smile back in social interaction?","For example, when someone familiar smiles or greets them.","Rarely smiles back in social interaction"],
  ["social","Does your child often seem withdrawn or apart from people around them?","Consider whether they notice or engage with people nearby.","Often seems withdrawn or apart from people around them"],
  ["social","Does your child rarely initiate contact or seek a response from other people?","For example, responding when called or sharing an interest.","Rarely initiates contact or seeks a response from other people"],
  ["social","Does your child have difficulty relating to people in age-expected ways?","Think about familiar adults as well as other children.","Has difficulty relating to people in age-expected ways"],
  ["social","Does your child have difficulty responding to social or everyday environmental cues?","For example, what is expected at home, school, or in public.","Has difficulty responding to social or everyday environmental cues"],
  ["social","Does your child mainly play alone or repeat the same play activity?","Consider play with people as well as toys.","Mainly plays alone or repeats the same play activity"],
  ["social","Does your child have difficulty taking turns during games or interaction?","For example, rolling a ball back and forth or waiting during a conversation.","Has difficulty taking turns during games or interaction"],
  ["social","Does your child have difficulty forming or keeping age-appropriate peer relationships?","Use your child's opportunities to interact with peers as context.","Has difficulty forming or keeping age-appropriate peer relationships"],
  ["emotional","Does your child show emotional reactions that do not fit the situation?","For example, laughing, crying, or becoming distressed unexpectedly.","Shows emotional reactions that do not fit the situation"],
  ["emotional","Does your child show unusually intense fear, anxiety, or other emotions?","Consider reactions much stronger than expected for the situation.","Shows unusually intense fear, anxiety, or other emotions"],
  ["emotional","Does your child often talk, laugh, smile, or whine to themselves without an apparent reason?","Answer only for patterns you have observed repeatedly.","Often talks, laughs, smiles, or whines to themselves without an apparent reason"],
  ["emotional","Does your child seem unaware of everyday danger for their age?","For example, hazards that usually make children pause or seek help.","Seems unaware of everyday danger for their age"],
  ["emotional","Does your child become unusually excited, overactive, or agitated without a clear reason?","Consider patterns rather than a one-off difficult day.","Becomes unusually excited, overactive, or agitated without a clear reason"],
  ["communication","Has your child lost words or speech they previously used?","A clear loss of a previously acquired ability matters here.","Lost words or speech they previously used"],
  ["communication","Does your child have difficulty using or understanding gestures, pointing, or other non-verbal communication?","For example, showing, pointing, nodding, or responding to gestures.","Has difficulty using or understanding gestures, pointing, or other non-verbal communication"],
  ["communication","Does your child repeat the same words or phrases in a fixed or repetitive way?","Consider language used out of context or repeated many times.","Repeats the same words or phrases in a fixed or repetitive way"],
  ["communication","Does your child repeat questions or phrases they have just heard instead of answering?","This is sometimes called echoing speech.","Repeats questions or phrases they have just heard instead of answering"],
  ["communication","Does your child often make unusual speech-like sounds or squeals that do not communicate a clear meaning?","Consider frequent patterns, not ordinary play sounds.","Often makes unusual speech-like sounds or squeals that do not communicate a clear meaning"],
  ["communication","Does your child have difficulty starting or continuing a back-and-forth conversation?","Take their language level and communication method into account.","Has difficulty starting or continuing a back-and-forth conversation"],
  ["communication","Does your child frequently use made-up or unclear words that others cannot understand?","Answer based on repeated communication, not a single new word.","Frequently uses made-up or unclear words that others cannot understand"],
  ["communication","Does your child regularly reverse pronouns, such as saying “you” when meaning “I”?","Consider whether this happens as a persistent pattern.","Regularly reverses pronouns, such as saying “you” when meaning “I”"],
  ["communication","Does your child have difficulty using language appropriately for the social situation?","For example, understanding how to ask, answer, or share information.","Has difficulty using language appropriately for the social situation"],
  ["behaviour","Does your child show repetitive body movements?","For example, repeated hand, finger, body, or object movements.","Shows repetitive body movements"],
  ["behaviour","Does your child have an unusually strong attachment to a particular non-living object?","Consider an attachment that interferes with daily activities.","Has an unusually strong attachment to a particular non-living object"],
  ["behaviour","Does your child often seem very restless or unusually overactive?","Consider whether this regularly interferes with everyday activities.","Often seems very restless or unusually overactive"],
  ["behaviour","Does your child show aggressive behaviour without a clear trigger?","For example, repeated hitting, kicking, or pinching.","Shows aggressive behaviour without a clear trigger"],
  ["behaviour","Does your child have frequent intense tantrums?","Consider their frequency and impact on daily life.","Has frequent intense tantrums"],
  ["behaviour","Does your child hurt themselves or attempt to hurt themselves?","For example, biting, hitting, or otherwise injuring themselves.","Hurts themselves or attempts to hurt themselves"],
  ["behaviour","Does your child strongly insist that routines, activities, or arrangements stay the same?","For example, distress with changed routes, schedules, or object placement.","Strongly insists that routines, activities, or arrangements stay the same"],
  ["sensory","Does your child react unusually strongly to sounds, light, touch, tastes, or textures?","For example, covering ears, avoiding touch, or strong food-texture reactions.","Reacts unusually strongly to sounds, light, touch, tastes, or textures"],
  ["sensory","Does your child stare into space for long periods and seem unaware of what is around them?","If this is new, prolonged, or concerning, discuss it with a clinician.","Stares into space for long periods and seems unaware of what is around them"],
  ["sensory","Does your child have difficulty following a moving person or object with their eyes?","Consider repeated observations, not a one-off distraction.","Has difficulty following a moving person or object with their eyes"],
  ["sensory","Does your child use vision in unusual ways?","For example, watching objects very close-up or from the corner of the eye.","Uses vision in unusual ways"],
  ["sensory","Does your child seem unusually insensitive to pain?","For example, showing little reaction when hurt.","Seems unusually insensitive to pain"],
  ["sensory","Does your child explore objects or people unusually by smelling, touching, or tasting them?","Consider a persistent pattern beyond typical age-related exploration.","Explores objects or people unusually by smelling, touching, or tasting them"],
  ["cognitive","Does your child have inconsistent attention or concentration during everyday activities?","Consider whether it occurs often enough to affect participation.","Has inconsistent attention or concentration during everyday activities"],
  ["cognitive","Does your child often take much longer than expected to respond to instructions or questions?","Take hearing, language, and the situation into account.","Often takes much longer than expected to respond to instructions or questions"],
  ["cognitive","Does your child show an unusually strong memory for particular details, facts, or routines?","This can be a strength; answer based on a noticeable pattern.","Shows an unusually strong memory for particular details, facts, or routines"],
  ["cognitive","Does your child show an unusually advanced ability in a narrow area?","For example, music, numbers, memory, or art relative to their overall development.","Shows an unusually advanced ability in a narrow area"],
]
export const ISAA_QUESTIONS: IsaaQuestion[] = raw.map(([domain, prompt, helper, reason], index) => ({ id: index + 1, domain, prompt, helper, reason }))
export const ISAA_ANSWER_OPTIONS = [[1,"Rarely","Up to about 20% of the time"],[2,"Sometimes","About 21–40%"],[3,"Frequently","About 41–60%"],[4,"Mostly","About 61–80%"],[5,"Almost always","About 81–100%"]].map(([value,label,detail]) => ({ value: value as IsaaAnswer, label: label as string, detail: detail as string }))
// A 0 answer means the item does not apply to the child or the caregiver has not had
// the chance to observe it. It carries no evidence, so it never closes a domain and
// never counts toward scores or completion totals.
export const ISAA_NOT_APPLICABLE_OPTION = { value: 0 as IsaaAnswer, label: "Not applicable or not observed", detail: "This answer is not scored; we'll ask about this area another way." }
export function isaaAnswerLabel(value: IsaaAnswer | undefined) {
  if (value === undefined) return "Not recorded"
  if (value === ISAA_NOT_APPLICABLE_OPTION.value) return ISAA_NOT_APPLICABLE_OPTION.label
  return ISAA_ANSWER_OPTIONS.find((option) => option.value === value)?.label || "Not recorded"
}

export function parseIsaaAnswers(value: unknown): Record<number, IsaaAnswer> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("The questionnaire answers could not be saved.")
  }

  const answers: Record<number, IsaaAnswer> = {}
  const validQuestionIds = new Set(ISAA_QUESTIONS.map((question) => question.id))
  for (const [rawId, rawAnswer] of Object.entries(value)) {
    const questionId = Number(rawId)
    if (
      !Number.isInteger(questionId)
      || !validQuestionIds.has(questionId)
      || typeof rawAnswer !== "number"
      || !Number.isInteger(rawAnswer)
      || rawAnswer < 0
      || rawAnswer > 5
    ) {
      throw new Error("The questionnaire contains an invalid answer.")
    }
    answers[questionId] = rawAnswer as IsaaAnswer
  }
  return answers
}
export type IsaaIntake = { relationship?: "parent" | "caregiver"; name?: string; email?: string; phone?: string; ageYears?: number; gender?: "girl" | "boy" | "another" | "prefer_not_to_say" }
export function isValidEmail(value: string) {
  const email = value.trim()
  if (email.length > 254 || !/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(email)) return false
  const [local, domain] = email.split("@")
  return Boolean(local && domain && local.length <= 64 && !local.startsWith(".") && !local.endsWith(".") && !local.includes("..") && !domain.includes(".."))
}
export function normalizePhoneNumber(value: string) {
  const input = value.trim()
  if (!/^[+()\d\s.-]+$/.test(input)) return null
  const digits = input.replace(/\D/g, "")
  if (digits.length < 8 || digits.length > 15 || /^0+$/.test(digits)) return null
  return input.startsWith("+") ? `+${digits}` : digits
}
export type IsaaScoreBand = "not_in_asd" | "borderline_asd" | "traits_of_asd"
export type IsaaSeverityLevel = "low" | "moderate" | "high" | "urgent"
export type IsaaRecommendation = "clinical_discussion" | "observe_and_review" | "prompt_attention"
export type IsaaDomainScore = { domain: IsaaDomain; label: string; score: number; maxScore: number; percent: number; answeredCount: number }
export type IsaaOutcome = {
  recommendation: IsaaRecommendation
  band: IsaaScoreBand
  severityLevel: IsaaSeverityLevel | null
  percentScore: number
  urgent: boolean
  reason: string
  evidence: { domain: IsaaDomain; label: string; items: string[] }[]
  domainScores: IsaaDomainScore[]
  totalScore: number
  maxScore: number
  completed: boolean
  confidence: "sufficient" | "more_information"
  screenedQuestionIds: number[]
}

export const ISAA_SEVERITY_LABELS: Record<IsaaSeverityLevel, string> = {
  low: "Low",
  moderate: "Moderate",
  high: "High",
  urgent: "Urgent",
}

export const ISAA_SEVERITY_DESCRIPTIONS: Record<IsaaSeverityLevel, string> = {
  low: "Fewer patterns stood out across the questions you answered.",
  moderate: "Some patterns stood out and may benefit from added support.",
  high: "Many patterns stood out, so a closer developmental check is recommended.",
  urgent: "A reported loss of speech, self-injury, or another safety concern needs prompt follow-up.",
}

export type IsaaSeverityGuidance = {
  title: string
  summary: string
  homeSupport: string
  professionalSupport: string
  repeatGuidance: string
}

export const ISAA_SEVERITY_GUIDANCE: Record<IsaaSeverityLevel, IsaaSeverityGuidance> = {
  low: {
    title: "Your answers show a lower level of concern",
    summary: "Only a smaller number of the patterns we asked about stood out in your answers. That is reassuring, although a questionnaire cannot rule out every developmental concern.",
    homeSupport: "Keep building connection through everyday talk and play, follow your child's interests, offer simple choices, and use calm, predictable routines. These everyday moments can strengthen communication, engagement, and daily skills.",
    professionalSupport: "This result alone does not call for an urgent appointment. If something still worries you, continues over time, or affects daily life, mention it at your child's next routine visit or contact a qualified developmental professional.",
    repeatGuidance: "There is no fixed repeat date. Repeat when you have observed a meaningful change or a clinician suggests it. If a new concern appears, ask for advice instead of waiting for another score.",
  },
  moderate: {
    title: "Some patterns are worth watching and supporting",
    summary: "Several answers stood out enough to place this result in the middle range. This suggests a moderate level of autism-related traits, and a clinician needs to confirm it. It is not an emergency.",
    homeSupport: "Use everyday routines for extra talking, shared play, simple choices, and practising one skill at a time. Children can build skills with consistent support. If recommended after an evaluation, speech and language, occupational, or developmental therapy may help with specific needs.",
    professionalSupport: "There is no need to panic. A routine appointment is a sensible next step if these patterns continue or affect communication, play, learning, sleep, eating, or family life. Take this summary with you.",
    repeatGuidance: "Repeat after enough time to observe a real change or after trying an agreed support plan. Do not keep retaking the questionnaire instead of discussing an ongoing concern.",
  },
  high: {
    title: "A closer developmental check would be helpful",
    summary: "Many of the patterns covered by this questionnaire appeared often in your answers. This suggests a high level of autism-related traits, and a clinician needs to confirm it. It does not predict your child's future.",
    homeSupport: "While you arrange an appointment, keep routines calm and predictable, use clear language, follow your child's lead in play, and notice what makes daily activities easier. Whatever explains these patterns, the right support can improve communication, coping, and daily skills.",
    professionalSupport: "You do not need to panic, but please book an appointment soon with your child's doctor or a qualified developmental professional. They can look at the whole picture and recommend support or therapy suited to your child's needs.",
    repeatGuidance: "Do not wait for a lower repeat score before seeking advice. Repeat only if a clinician recommends it or to track an agreed support plan.",
  },
  urgent: {
    title: "Please follow up promptly",
    summary: "One of your answers described a loss of words or speech, self-injury, or another safety concern. That specific change or safety issue needs prompt attention, whatever the rest of the result shows.",
    homeSupport: "Stay close to your child, reduce immediate hazards, and note when and where the change or behaviour happens so you can share clear examples with a clinician. The right support can help your child communicate needs, cope more safely, and build daily skills.",
    professionalSupport: "Try not to panic, but contact your child's doctor or another qualified clinician promptly. If your child is in immediate danger or has a serious injury, contact local emergency services now.",
    repeatGuidance: "Do not wait to repeat the questionnaire. Seek advice about the specific concern first, and repeat later only if a clinician suggests it.",
  },
}

export const ISAA_SCORE_LEVELS = [
  { level: "low", label: "Low", range: "Below 31%", minimum: 0, meaning: "Fewer of the listed patterns were reported often." },
  { level: "moderate", label: "Moderate", range: "31% to under 71%", minimum: 31, meaning: "Some patterns were reported often enough to stand out." },
  { level: "high", label: "High", range: "71% and above", minimum: 71, meaning: "Many patterns were reported often enough to stand out." },
] as const satisfies ReadonlyArray<{
  level: Exclude<IsaaSeverityLevel, "urgent">
  label: string
  range: string
  minimum: number
  meaning: string
}>

export const ISAA_QUESTIONNAIRE_DETAILS = {
  duration: "Usually 5–10 minutes",
  format: "The questions adapt to your answers, so the exact number can vary.",
  observation: "Answer from what you usually notice across everyday situations, rather than one unusually good or difficult day.",
  repeat: "There is no fixed repeat schedule. Repeat when there has been a meaningful change or a clinician suggests it; do not wait to repeat if a new concern appears.",
} as const

export const ISAA_RECOMMENDATION_LABELS: Record<IsaaRecommendation, string> = {
  clinical_discussion: "Clinical discussion",
  observe_and_review: "Observe and review",
  prompt_attention: "Prompt clinical attention",
}

type IsaaSeveritySource = {
  severityLevel?: IsaaSeverityLevel | string | null
  completed?: boolean
  urgent?: boolean
  band?: IsaaScoreBand | string
  percentScore?: number
  recommendation?: IsaaRecommendation | string
}

export function resolveIsaaSeverityLevel(outcome?: IsaaSeveritySource | null): IsaaSeverityLevel | null {
  if (!outcome || outcome.completed === false) return null
  if (outcome.severityLevel && Object.prototype.hasOwnProperty.call(ISAA_SEVERITY_LABELS, outcome.severityLevel)) {
    return outcome.severityLevel as IsaaSeverityLevel
  }
  if (outcome.urgent) return "urgent"
  if (outcome.band === "traits_of_asd") return "high"
  if (outcome.band === "borderline_asd") return "moderate"
  if (outcome.band === "not_in_asd") return "low"
  if (typeof outcome.percentScore === "number" && Number.isFinite(outcome.percentScore)) {
    if (outcome.percentScore >= ISAA_SCORE_LEVELS[2].minimum) return "high"
    if (outcome.percentScore >= ISAA_SCORE_LEVELS[1].minimum) return "moderate"
    return "low"
  }
  if (outcome.recommendation === "prompt_attention") return "high"
  if (outcome.recommendation === "clinical_discussion") return "moderate"
  if (outcome.recommendation === "observe_and_review") return "low"
  return null
}

export function isaaSeverityLabel(level?: IsaaSeverityLevel | null) {
  return level ? ISAA_SEVERITY_LABELS[level] : "Pending"
}

export function formatIsaaPercent(value: number) {
  if (!Number.isFinite(value)) return "0%"
  const clamped = Math.min(100, Math.max(0, value))
  const displayed = Math.floor((clamped + Number.EPSILON) * 10) / 10
  return `${Number.isInteger(displayed) ? displayed : displayed.toFixed(1)}%`
}

export function isaaRecommendationLabel(value?: IsaaRecommendation | string | null) {
  if (!value) return "Not available"
  if (Object.prototype.hasOwnProperty.call(ISAA_RECOMMENDATION_LABELS, value)) {
    return ISAA_RECOMMENDATION_LABELS[value as IsaaRecommendation]
  }
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase())
}
// Per-domain score, on the same "percent of max possible for items actually
// answered" basis as the overall percentScore, so the two are comparable.
export function isaaDomainScores(answers: Record<number, IsaaAnswer>): IsaaDomainScore[] {
  return (Object.keys(ISAA_DOMAINS) as IsaaDomain[]).map((domain) => {
    const scoredItems = ISAA_QUESTIONS.filter((q) => q.domain === domain && (answers[q.id] || 0) > 0)
    const score = scoredItems.reduce((sum, q) => sum + (answers[q.id] || 0), 0)
    const domainMax = scoredItems.length * 5
    return { domain, label: ISAA_DOMAINS[domain], score, maxScore: domainMax, percent: domainMax > 0 ? (score / domainMax) * 100 : 0, answeredCount: scoredItems.length }
  })
}
// The questionnaire is adaptive and can stop anywhere between 10 and 36 scored
// items, so bands are applied to the percentage of the max possible score for
// the items actually answered, not the raw total.
export function isaaScoreBand(percentScore: number): IsaaScoreBand {
  if (percentScore >= ISAA_SCORE_LEVELS[2].minimum) return "traits_of_asd"
  if (percentScore >= ISAA_SCORE_LEVELS[1].minimum) return "borderline_asd"
  return "not_in_asd"
}
// Every domain has a core question, so each of the six ISAA domains is asked at least once.
const CORE = [1,4,15,16,20,24,30,31,10,37,29]
const RELATED: Record<number, number[]> = { 1:[2,3,4,5,7,8,9], 4:[5,6,7,8,9], 10:[11,12,13,14], 15:[16,17,18,19,20,21,22,23], 16:[20,23], 20:[17,18,21,22,23], 24:[25,26,27,28,29,30], 30:[24,28], 31:[32,33,34,35,36], 37:[38,39,40], 29:[] }
// The questionnaire cannot finish until every domain has been covered.
const REQUIRED_DOMAINS = Object.keys(ISAA_DOMAINS) as IsaaDomain[]

// Question ids in the order the caregiver answered them. `answerOrder` is the recorded order;
// any answered id missing from it (a draft saved before the order was tracked) is treated as
// older than the recorded ones, in ascending id order.
export function isaaAnswerOrder(answers: Record<number, IsaaAnswer>, answerOrder: readonly number[] = []): number[] {
  const answered = new Set(Object.keys(answers).map(Number))
  const recorded: number[] = []
  for (const id of answerOrder) if (answered.has(id) && !recorded.includes(id)) recorded.push(id)
  const unrecorded = [...answered].filter((id) => !recorded.includes(id)).sort((a, b) => a - b)
  return [...unrecorded, ...recorded]
}

export function nextIsaaQuestionId(answers: Record<number, IsaaAnswer>, answerOrder: readonly number[] = []) {
  const unanswered = ISAA_QUESTIONS.filter((q) => answers[q.id] === undefined); if (!unanswered.length) return null
  if (isScreeningComplete(answers)) return null
  if (Object.keys(answers).length === 0) return CORE[0]
  // Object keys are always listed in ascending numeric order, so the most recent answer must
  // come from the recorded answer order, not from the answers object itself.
  const mostRecentAnswer = isaaAnswerOrder(answers, answerOrder).at(-1)
  const mostRecentValue = mostRecentAnswer === undefined ? undefined : answers[mostRecentAnswer]
  if (mostRecentAnswer !== undefined && mostRecentValue !== undefined && mostRecentValue >= 2) {
    const related = (RELATED[mostRecentAnswer] || []).find((id) => answers[id] === undefined)
    if (related) return related
  }
  if (mostRecentAnswer !== undefined && mostRecentValue === ISAA_NOT_APPLICABLE_OPTION.value) {
    // "Not applicable" carries no evidence, so keep the domain open: try the
    // related cluster first, then any unanswered item from the same domain.
    const domain = ISAA_QUESTIONS.find((q) => q.id === mostRecentAnswer)?.domain
    const sibling = (RELATED[mostRecentAnswer] || []).find((id) => answers[id] === undefined)
      ?? ISAA_QUESTIONS.find((q) => q.domain === domain && answers[q.id] === undefined)?.id
    if (sibling !== undefined) return sibling
  }
  const core = CORE.find((id) => answers[id] === undefined); if (core) return core
  const average = (domain: IsaaDomain) => { const values = ISAA_QUESTIONS.filter((q) => q.domain === domain).map((q) => answers[q.id]).filter((value) => (value || 0) > 0); return values.length ? values.reduce<number>((a,b) => a + b,0) / values.length : 0 }
  return unanswered.sort((a,b) => average(b.domain) - average(a.domain) || a.id - b.id)[0].id
}
export function isScreeningComplete(answers: Record<number, IsaaAnswer>) {
  const addressed = (id: number) => answers[id] !== undefined
  if ((answers[15] || 0) >= 3 || (answers[29] || 0) >= 3) return addressed(15) && addressed(29)
  const scored = ISAA_QUESTIONS.filter((q) => (answers[q.id] || 0) > 0)
  const elevatedDomains = new Set(scored.filter((q) => (answers[q.id] || 0) >= 3).map((q) => q.domain))
  // A domain counts as covered once it has a scored answer, or once every item in
  // it has been addressed — otherwise an all-"not applicable" domain would never complete.
  const domainCovered = (domain: IsaaDomain) => {
    const items = ISAA_QUESTIONS.filter((q) => q.domain === domain)
    return items.some((q) => (answers[q.id] || 0) > 0) || items.every((q) => answers[q.id] !== undefined)
  }
  return addressed(29) && scored.length >= 10 && REQUIRED_DOMAINS.every(domainCovered) && (elevatedDomains.size >= 2 || scored.length >= 12)
}
export function createIsaaOutcome(answers: Record<number, IsaaAnswer>): IsaaOutcome {
  const completed = isScreeningComplete(answers); const totalScore = ISAA_QUESTIONS.reduce((sum,q) => sum + (answers[q.id] || 0),0)
  const scoredCount = ISAA_QUESTIONS.filter((q) => (answers[q.id] || 0) > 0).length
  const evidence = (Object.keys(ISAA_DOMAINS) as IsaaDomain[]).map((domain) => ({ domain, label: ISAA_DOMAINS[domain], items: ISAA_QUESTIONS.filter((q) => q.domain === domain && (answers[q.id] || 0) >= 3).map((q) => q.prompt) })).filter((x) => x.items.length)
  const urgent = (answers[15] || 0) >= 3 || (answers[29] || 0) >= 3
  const maxScore = scoredCount * 5
  const percentScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0
  const band = isaaScoreBand(percentScore)
  // A safety flag (speech loss or self-injury risk) always pins the result to the
  // most urgent tier, even if the overall score alone would land lower.
  const recommendation = urgent || band === "traits_of_asd" ? "prompt_attention" : band === "borderline_asd" ? "clinical_discussion" : "observe_and_review"
  const severityLevel: IsaaSeverityLevel | null = completed
    ? urgent
      ? "urgent"
      : band === "traits_of_asd"
        ? "high"
        : band === "borderline_asd"
          ? "moderate"
          : "low"
    : null
  const reason = completed && severityLevel
    ? ISAA_SEVERITY_GUIDANCE[severityLevel].summary
    : urgent
      ? "The questionnaire is still in progress, but a reported loss of speech, self-injury, or another safety concern is important to follow up."
      : "The questionnaire is still in progress, so the current score should not be treated as a final result."
  return { recommendation, band: urgent ? "traits_of_asd" : band, severityLevel, percentScore, urgent, reason, evidence, domainScores: isaaDomainScores(answers), totalScore, maxScore, completed, confidence: completed ? "sufficient" : "more_information", screenedQuestionIds: Object.keys(answers).map(Number).sort((a,b) => a-b) }
}
export function isaaMessages(answers: Record<number, IsaaAnswer>, intake?: IsaaIntake) {
  const intakeMessages = intake ? [["relationship", "Are you the child's parent or caregiver?", intake.relationship === "parent" ? "Parent" : "Caregiver"], ["name", "What is your name?", intake.name], ["email", "What is your email address?", intake.email], ["phone", "What is your phone number?", intake.phone], ["age", "How old is your child?", intake.ageYears ? `${intake.ageYears} years` : undefined], ["gender", "What is your child's gender?", intake.gender?.replaceAll("_", " ")]].flatMap(([key, question, answer]) => answer ? [{ id:`isaa-intake-question-${key}`, role:"ai" as const, type:"text" as const, content:question }, { id:`isaa-intake-answer-${key}`, role:"user" as const, type:"text" as const, content:answer }] : []) : []
  return [...intakeMessages, ...ISAA_QUESTIONS.flatMap((q) => answers[q.id] !== undefined ? [{ id:`isaa-question-${q.id}`, role:"ai" as const, type:"text" as const, content:`Question ${q.id}: ${q.prompt}` },{ id:`isaa-answer-${q.id}`, role:"user" as const, type:"text" as const, content:isaaAnswerLabel(answers[q.id]) }] : [])]
}
