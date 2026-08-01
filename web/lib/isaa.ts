export type IsaaDomain = "social" | "emotional" | "communication" | "behaviour" | "sensory" | "cognitive"
export type IsaaAnswer = 0 | 1 | 2 | 3 | 4 | 5
export type IsaaQuestion = { id: number; domain: IsaaDomain; prompt: string; helper: string }

export const ISAA_DOMAINS: Record<IsaaDomain, string> = {
  social: "Social relationship and reciprocity", emotional: "Emotional responsiveness", communication: "Speech, language and communication", behaviour: "Behaviour patterns", sensory: "Sensory aspects", cognitive: "Cognitive component",
}

const raw: [IsaaDomain, string, string][] = [
  ["social","Does your child avoid or have difficulty maintaining eye contact?","Consider everyday interaction in a way that is meaningful for your child's age."],
  ["social","Does your child rarely smile back in social interaction?","For example, when someone familiar smiles or greets them."],
  ["social","Does your child often seem withdrawn or apart from people around them?","Consider whether they notice or engage with people nearby."],
  ["social","Does your child rarely initiate contact or seek a response from other people?","For example, responding when called or sharing an interest."],
  ["social","Does your child have difficulty relating to people in age-expected ways?","Think about familiar adults as well as other children."],
  ["social","Does your child have difficulty responding to social or everyday environmental cues?","For example, what is expected at home, school, or in public."],
  ["social","Does your child mainly play alone or repeat the same play activity?","Consider play with people as well as toys."],
  ["social","Does your child have difficulty taking turns during games or interaction?","For example, rolling a ball back and forth or waiting during a conversation."],
  ["social","Does your child have difficulty forming or keeping age-appropriate peer relationships?","Use your child's opportunities to interact with peers as context."],
  ["emotional","Does your child show emotional reactions that do not fit the situation?","For example, laughing, crying, or becoming distressed unexpectedly."],
  ["emotional","Does your child show unusually intense fear, anxiety, or other emotions?","Consider reactions much stronger than expected for the situation."],
  ["emotional","Does your child often talk, laugh, smile, or whine to themselves without an apparent reason?","Answer only for patterns you have observed repeatedly."],
  ["emotional","Does your child seem unaware of everyday danger for their age?","For example, hazards that usually make children pause or seek help."],
  ["emotional","Does your child become unusually excited, overactive, or agitated without a clear reason?","Consider patterns rather than a one-off difficult day."],
  ["communication","Has your child lost words or speech they previously used?","A clear loss of a previously acquired ability matters here."],
  ["communication","Does your child have difficulty using or understanding gestures, pointing, or other non-verbal communication?","For example, showing, pointing, nodding, or responding to gestures."],
  ["communication","Does your child repeat the same words or phrases in a fixed or repetitive way?","Consider language used out of context or repeated many times."],
  ["communication","Does your child repeat questions or phrases they have just heard instead of answering?","This is sometimes called echoing speech."],
  ["communication","Does your child often make unusual speech-like sounds or squeals that do not communicate a clear meaning?","Consider frequent patterns, not ordinary play sounds."],
  ["communication","Does your child have difficulty starting or continuing a back-and-forth conversation?","Take their language level and communication method into account."],
  ["communication","Does your child frequently use made-up or unclear words that others cannot understand?","Answer based on repeated communication, not a single new word."],
  ["communication","Does your child regularly reverse pronouns, such as saying “you” when meaning “I”?","Consider whether this happens as a persistent pattern."],
  ["communication","Does your child have difficulty using language appropriately for the social situation?","For example, understanding how to ask, answer, or share information."],
  ["behaviour","Does your child show repetitive body movements?","For example, repeated hand, finger, body, or object movements."],
  ["behaviour","Does your child have an unusually strong attachment to a particular non-living object?","Consider an attachment that interferes with daily activities."],
  ["behaviour","Does your child often seem very restless or unusually overactive?","Consider whether this regularly interferes with everyday activities."],
  ["behaviour","Does your child show aggressive behaviour without a clear trigger?","For example, repeated hitting, kicking, or pinching."],
  ["behaviour","Does your child have frequent intense tantrums?","Consider their frequency and impact on daily life."],
  ["behaviour","Does your child hurt themselves or attempt to hurt themselves?","For example, biting, hitting, or otherwise injuring themselves."],
  ["behaviour","Does your child strongly insist that routines, activities, or arrangements stay the same?","For example, distress with changed routes, schedules, or object placement."],
  ["sensory","Does your child react unusually strongly to sounds, light, touch, tastes, or textures?","For example, covering ears, avoiding touch, or strong food-texture reactions."],
  ["sensory","Does your child stare into space for long periods and seem unaware of what is around them?","If this is new, prolonged, or concerning, discuss it with a clinician."],
  ["sensory","Does your child have difficulty following a moving person or object with their eyes?","Consider repeated observations, not a one-off distraction."],
  ["sensory","Does your child use vision in unusual ways?","For example, watching objects very close-up or from the corner of the eye."],
  ["sensory","Does your child seem unusually insensitive to pain?","For example, showing little reaction when hurt."],
  ["sensory","Does your child explore objects or people unusually by smelling, touching, or tasting them?","Consider a persistent pattern beyond typical age-related exploration."],
  ["cognitive","Does your child have inconsistent attention or concentration during everyday activities?","Consider whether it occurs often enough to affect participation."],
  ["cognitive","Does your child often take much longer than expected to respond to instructions or questions?","Take hearing, language, and the situation into account."],
  ["cognitive","Does your child show an unusually strong memory for particular details, facts, or routines?","This can be a strength; answer based on a noticeable pattern."],
  ["cognitive","Does your child show an unusually advanced ability in a narrow area?","For example, music, numbers, memory, or art relative to their overall development."],
]
export const ISAA_QUESTIONS: IsaaQuestion[] = raw.map(([domain, prompt, helper], index) => ({ id: index + 1, domain, prompt, helper }))
export const ISAA_ANSWER_OPTIONS = [[1,"Rarely","Up to about 20% of the time"],[2,"Sometimes","About 21–40%"],[3,"Frequently","About 41–60%"],[4,"Mostly","About 61–80%"],[5,"Almost always","About 81–100%"]].map(([value,label,detail]) => ({ value: value as IsaaAnswer, label: label as string, detail: detail as string }))
// A 0 answer means the item does not apply to the child or the caregiver has not had
// the chance to observe it. It carries no evidence, so it never closes a domain and
// never counts toward scores or completion totals.
export const ISAA_NOT_APPLICABLE_OPTION = { value: 0 as IsaaAnswer, label: "Not applicable or not observed", detail: "We'll ask about this area in a different way." }
export function isaaAnswerLabel(value: IsaaAnswer | undefined) {
  if (value === undefined) return "Not recorded"
  if (value === ISAA_NOT_APPLICABLE_OPTION.value) return ISAA_NOT_APPLICABLE_OPTION.label
  return ISAA_ANSWER_OPTIONS.find((option) => option.value === value)?.label || "Not recorded"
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
export type IsaaDomainScore = { domain: IsaaDomain; label: string; score: number; maxScore: number; percent: number; answeredCount: number }
export type IsaaOutcome = { recommendation: "clinical_discussion" | "observe_and_review" | "prompt_attention"; band: IsaaScoreBand; percentScore: number; urgent: boolean; reason: string; evidence: { domain: IsaaDomain; label: string; items: string[] }[]; domainScores: IsaaDomainScore[]; totalScore: number; maxScore: number; completed: boolean; confidence: "sufficient" | "more_information"; screenedQuestionIds: number[] }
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
  if (percentScore >= 71) return "traits_of_asd"
  if (percentScore >= 31) return "borderline_asd"
  return "not_in_asd"
}
const CORE = [1,4,15,16,20,24,30,31,29]
const RELATED: Record<number, number[]> = { 1:[2,3,4,5,7,8,9], 4:[5,6,7,8,9], 15:[16,17,18,19,20,21,22,23], 16:[20,23], 20:[17,18,21,22,23], 24:[25,26,27,28,29,30], 30:[24,28], 31:[32,33,34,35,36], 29:[] }
const KEY_DOMAINS: IsaaDomain[] = ["social", "communication", "behaviour", "sensory"]
export function nextIsaaQuestionId(answers: Record<number, IsaaAnswer>) {
  const unanswered = ISAA_QUESTIONS.filter((q) => answers[q.id] === undefined); if (!unanswered.length) return null
  if (isScreeningComplete(answers)) return null
  if (Object.keys(answers).length === 0) return CORE[0]
  const mostRecentAnswer = Object.keys(answers).map(Number).at(-1)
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
  return addressed(29) && scored.length >= 10 && KEY_DOMAINS.every(domainCovered) && (elevatedDomains.size >= 2 || scored.length >= 12)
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
  const reason = urgent
    ? "A response points to a change in your child's speech, or a safety concern, that is worth checking on soon."
    : band === "traits_of_asd"
      ? "The overall score suggests traits associated with the autism spectrum."
      : band === "borderline_asd"
        ? "The overall score falls in the borderline range of the autism spectrum."
        : "The overall score does not currently suggest a clear pattern within the autism spectrum."
  return { recommendation, band: urgent ? "traits_of_asd" : band, percentScore, urgent, reason, evidence, domainScores: isaaDomainScores(answers), totalScore, maxScore, completed, confidence: completed ? "sufficient" : "more_information", screenedQuestionIds: Object.keys(answers).map(Number).sort((a,b) => a-b) }
}
export function isaaMessages(answers: Record<number, IsaaAnswer>, intake?: IsaaIntake) {
  const intakeMessages = intake ? [["relationship", "Are you the child's parent or caregiver?", intake.relationship === "parent" ? "Parent" : "Caregiver"], ["name", "What is your name?", intake.name], ["email", "What is your email address?", intake.email], ["phone", "What is your phone number?", intake.phone], ["age", "How old is your child?", intake.ageYears ? `${intake.ageYears} years` : undefined], ["gender", "What is your child's gender?", intake.gender?.replaceAll("_", " ")]].flatMap(([key, question, answer]) => answer ? [{ id:`isaa-intake-question-${key}`, role:"ai" as const, type:"text" as const, content:question }, { id:`isaa-intake-answer-${key}`, role:"user" as const, type:"text" as const, content:answer }] : []) : []
  return [...intakeMessages, ...ISAA_QUESTIONS.flatMap((q) => answers[q.id] !== undefined ? [{ id:`isaa-question-${q.id}`, role:"ai" as const, type:"text" as const, content:`Question ${q.id}: ${q.prompt}` },{ id:`isaa-answer-${q.id}`, role:"user" as const, type:"text" as const, content:isaaAnswerLabel(answers[q.id]) }] : [])]
}
