import "server-only"

// SHAP and LIME explanations for the review-support classifiers. This mirrors
// ml/vaakya_ml/explain.py; test/classifier.test.ts checks both against cases computed in Python
// (SHAP there is itself checked against the shap library, LIME uses the lime library's regression).
//
// SHAP: exact path-dependent TreeSHAP over the exported trees, on the calibrated log-odds scale.
//   baseValue + sum(contributions) equals the log-odds of the reported probability.
// LIME: a local linear surrogate over interpretable components (answered questions, discussed
//   domains, raised red flags, age). Each perturbed sample hides some components as if never asked.
import { ISAA_DOMAINS, ISAA_QUESTIONS, type IsaaAnswer, type IsaaDomain } from "@/lib/isaa"
import type { LlamaScreeningExtraction, ScreeningDomain } from "@/lib/screening"
import { conversationFeatures, isaaFeatures } from "./features"
import { binaryProbability, CONVERSATION_MODEL, ISAA_MODEL, predictWithModel, type ClassifierModel, type ClassifierPrediction } from "./model"

type Tree = { f: number[]; t: number[]; l: number[]; r: number[]; m: number[]; v: number[]; c: number[] }
type BinaryHead = ClassifierModel["heads"]["asd"]
type PathElement = { d: number; z: number; o: number; w: number }

// ---------------------------------------------------------------------------
// TreeSHAP (Lundberg et al., 2020, Algorithm 2)
// ---------------------------------------------------------------------------

function extend(path: PathElement[], z: number, o: number, d: number): PathElement[] {
  const next = path.map((e) => ({ ...e }))
  const depth = next.length
  next.push({ d, z, o, w: depth === 0 ? 1 : 0 })
  for (let i = depth - 1; i >= 0; i--) {
    next[i + 1].w += (o * next[i].w * (i + 1)) / (depth + 1)
    next[i].w = (z * next[i].w * (depth - i)) / (depth + 1)
  }
  return next
}

function unwind(path: PathElement[], i: number): PathElement[] {
  const next = path.map((e) => ({ ...e }))
  const depth = next.length - 1
  let n = next[depth].w
  const { z, o } = next[i]
  for (let j = depth - 1; j >= 0; j--) {
    if (o !== 0) {
      const tmp = next[j].w
      next[j].w = (n * (depth + 1)) / ((j + 1) * o)
      n = tmp - (next[j].w * z * (depth - j)) / (depth + 1)
    } else {
      next[j].w = (next[j].w * (depth + 1)) / (z * (depth - j))
    }
  }
  for (let j = i; j < depth; j++) {
    next[j].d = next[j + 1].d
    next[j].z = next[j + 1].z
    next[j].o = next[j + 1].o
  }
  next.pop()
  return next
}

function treeShap(tree: Tree, x: number[], phi: number[]) {
  const recurse = (node: number, parentPath: PathElement[], z: number, o: number, d: number) => {
    let path = extend(parentPath, z, o, d)
    if (tree.f[node] === -1) {
      for (let i = 1; i < path.length; i++) {
        const w = unwind(path, i).reduce((sum, e) => sum + e.w, 0)
        phi[path[i].d] += w * (path[i].o - path[i].z) * tree.v[node]
      }
      return
    }
    const feature = tree.f[node]
    const value = x[feature]
    const goesLeft = Number.isNaN(value) ? Boolean(tree.m[node]) : value <= tree.t[node]
    const hot = goesLeft ? tree.l[node] : tree.r[node]
    const cold = goesLeft ? tree.r[node] : tree.l[node]
    let iz = 1
    let io = 1
    const k = path.findIndex((e, index) => index > 0 && e.d === feature)
    if (k > 0) {
      iz = path[k].z
      io = path[k].o
      path = unwind(path, k)
    }
    recurse(hot, path, (iz * tree.c[hot]) / tree.c[node], io, feature)
    recurse(cold, path, (iz * tree.c[cold]) / tree.c[node], 0, feature)
  }
  recurse(0, [], 1, 1, -1)
}

function treeExpectation(tree: Tree) {
  let sum = 0
  for (let i = 0; i < tree.f.length; i++) if (tree.f[i] === -1) sum += tree.v[i] * tree.c[i]
  return sum / tree.c[0]
}

export function shapValues(head: BinaryHead, x: number[]): { baseValue: number; contributions: number[] } {
  const phi = new Array<number>(x.length).fill(0)
  let expected = head.baseline
  for (const tree of head.trees as Tree[]) {
    treeShap(tree, x, phi)
    expected += treeExpectation(tree)
  }
  const { a, b } = head.calibration
  return { baseValue: a * expected + b, contributions: phi.map((p) => a * p) }
}

// ---------------------------------------------------------------------------
// LIME
// ---------------------------------------------------------------------------

const KERNEL_WIDTH = 25
const RIDGE_ALPHA = 1
export const DEFAULT_LIME_SAMPLES = 1000

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1) >>> 0
    t = ((t + Math.imul(t ^ (t >>> 7), t | 61)) >>> 0) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function limeMasks(components: number, samples: number, seed: number): number[][] {
  const draw = mulberry32(seed)
  const masks = [new Array<number>(components).fill(1)]
  for (let s = 1; s < samples; s++) {
    const hide = 1 + Math.floor(draw() * components)
    const order = Array.from({ length: components }, (_, i) => i)
    for (let i = 0; i < hide; i++) {
      const j = i + Math.floor(draw() * (components - i))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    const mask = new Array<number>(components).fill(1)
    for (let i = 0; i < hide; i++) mask[order[i]] = 0
    masks.push(mask)
  }
  return masks
}

function limeDistance(mask: number[]) {
  const kept = mask.reduce((a, b) => a + b, 0)
  return kept === 0 ? 100 : (1 - Math.sqrt(kept / mask.length)) * 100
}

function solve(matrix: number[][], vector: number[]): number[] {
  const n = vector.length
  const a = matrix.map((row, i) => [...row, vector[i]])
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / a[col][col]
      for (let k = col; k <= n; k++) a[row][k] -= factor * a[col][k]
    }
  }
  const out = new Array<number>(n).fill(0)
  for (let row = n - 1; row >= 0; row--) {
    let sum = a[row][n]
    for (let k = row + 1; k < n; k++) sum -= a[row][k] * out[k]
    out[row] = sum / a[row][row]
  }
  return out
}

// Weighted ridge regression with an unpenalised intercept, as scikit-learn's Ridge fits it.
function weightedRidge(X: number[][], y: number[], w: number[]) {
  const p = X[0].length
  const wSum = w.reduce((a, b) => a + b, 0)
  const xMean = Array.from({ length: p }, (_, j) => X.reduce((s, row, i) => s + w[i] * row[j], 0) / wSum)
  const yMean = y.reduce((s, v, i) => s + w[i] * v, 0) / wSum
  const gram = Array.from({ length: p }, () => new Array<number>(p).fill(0))
  const rhs = new Array<number>(p).fill(0)
  X.forEach((row, i) => {
    const centered = row.map((v, j) => v - xMean[j])
    for (let j = 0; j < p; j++) {
      rhs[j] += w[i] * centered[j] * (y[i] - yMean)
      for (let k = 0; k < p; k++) gram[j][k] += w[i] * centered[j] * centered[k]
    }
  })
  for (let j = 0; j < p; j++) gram[j][j] += RIDGE_ALPHA
  const coef = solve(gram, rhs)
  const intercept = yMean - coef.reduce((s, c, j) => s + c * xMean[j], 0)
  const predict = (row: number[]) => intercept + row.reduce((s, v, j) => s + v * coef[j], 0)
  const residual = X.reduce((s, row, i) => s + w[i] * (y[i] - predict(row)) ** 2, 0)
  const spread = y.reduce((s, v, i) => s + w[i] * (v - yMean) ** 2, 0)
  return { coef, intercept, score: spread > 0 ? 1 - residual / spread : 1 }
}

function limeRegression(head: BinaryHead, components: number, featurize: (mask: number[]) => number[], samples: number, seed: number) {
  const masks = limeMasks(components, samples, seed)
  const targets = masks.map((mask) => binaryProbability(head, featurize(mask)))
  const weights = masks.map((mask) => Math.sqrt(Math.exp(-(limeDistance(mask) ** 2) / KERNEL_WIDTH ** 2)))
  return weightedRidge(masks, targets, weights)
}

// ---------------------------------------------------------------------------
// Readable names
// ---------------------------------------------------------------------------

const ISAA_STAT_LABELS: Record<string, string> = {
  mean: "average answer",
  max: "highest answer",
  scored: "questions scored",
  elevated: "answers at frequently or above",
  na: "answers marked not applicable",
}
const ISAA_GLOBAL_LABELS: Record<string, string> = {
  answered: "Questions answered",
  scored: "Questions scored",
  not_applicable: "Answers marked not applicable",
  total: "Total score",
  percent: "Overall percentage score",
  elevated: "Answers at frequently or above",
  elevated_domains: "Areas with a frequent pattern",
  speech_loss_flag: "Reported loss of speech",
  self_injury_flag: "Reported self-injury",
  completed: "Questionnaire completed",
  age_years: "Child's age",
}
const SCREENING_DOMAIN_LABELS: Record<ScreeningDomain, string> = {
  social_communication: "Social communication",
  language_communication: "Language and communication",
  restricted_repetitive: "Restricted and repetitive behaviour",
  sensory: "Sensory responses",
  emotional_regulation: "Emotional regulation",
  adaptive_functioning: "Adaptive functioning",
}
const CONVERSATION_STAT_LABELS: Record<string, string> = {
  strength: "strength of evidence",
  age_relevance: "atypical for age",
  indicators: "behaviours described",
  app_score: "review score",
}
type RedFlag = keyof LlamaScreeningExtraction["red_flags"]
const FLAG_LABELS: Record<RedFlag, string> = {
  language_regression: "Loss of language",
  skill_regression: "Loss of skills",
  self_harm_or_safety_risk: "Self-harm or safety concern",
  major_daily_impairment: "Major impact on daily life",
}
const CONVERSATION_GLOBAL_LABELS: Record<string, string> = {
  affected_domains: "Areas with concerns",
  indicator_total: "Behaviours described in total",
  app_total_score: "Total review score",
  domains_with_information: "Areas discussed",
  age_months: "Child's age",
  confidence: "Extraction confidence",
}

const questionLabel = (id: number) => `Q${id}: ${ISAA_QUESTIONS.find((q) => q.id === id)?.reason ?? "Question"}`

export function featureLabel(kind: ClassifierModel["kind"], feature: string): string {
  if (kind === "isaa_questionnaire") {
    const item = /^item_(\d+)$/.exec(feature)
    if (item) return questionLabel(Number(item[1]))
    const na = /^na_(\d+)$/.exec(feature)
    if (na) return `${questionLabel(Number(na[1]))} (not applicable)`
    const [domain, ...rest] = feature.split("_")
    if (domain in ISAA_DOMAINS && ISAA_STAT_LABELS[rest.join("_")]) {
      return `${ISAA_DOMAINS[domain as IsaaDomain]}: ${ISAA_STAT_LABELS[rest.join("_")]}`
    }
    return ISAA_GLOBAL_LABELS[feature] ?? feature
  }
  if (feature.startsWith("flag_")) return FLAG_LABELS[feature.slice(5) as RedFlag] ?? feature
  const domain = (Object.keys(SCREENING_DOMAIN_LABELS) as ScreeningDomain[]).find((d) => feature.startsWith(`${d}_`))
  if (domain) return `${SCREENING_DOMAIN_LABELS[domain]}: ${CONVERSATION_STAT_LABELS[feature.slice(domain.length + 1)] ?? feature}`
  return CONVERSATION_GLOBAL_LABELS[feature] ?? feature
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export type ShapContribution = { feature: string; label: string; value: number | null; contribution: number }
export type LimeWeight = { component: string; label: string; weight: number }

export type ClassifierExplanation = {
  prediction: ClassifierPrediction
  shap: {
    // Calibrated log-odds of autism for an average training session, and the per-feature shifts that
    // move it to this session's log-odds. Sorted by absolute size; zero contributions are omitted.
    baseValue: number
    outputValue: number
    contributions: ShapContribution[]
  }
  // Null when the session has no components to vary (for example, nothing answered yet).
  lime: { intercept: number; score: number; weights: LimeWeight[] } | null
}

export type ExplainOptions = { limeSamples?: number; seed?: number }

function buildExplanation(
  model: ClassifierModel,
  x: number[],
  components: { name: string; label: string }[],
  featurize: (mask: number[]) => number[],
  options: ExplainOptions,
): ClassifierExplanation {
  const prediction = predictWithModel(model, x)
  const { baseValue, contributions } = shapValues(model.heads.asd, x)
  const shap = {
    baseValue,
    outputValue: baseValue + contributions.reduce((a, b) => a + b, 0),
    contributions: model.features
      .map((feature, i) => ({ feature, label: featureLabel(model.kind, feature), value: Number.isNaN(x[i]) ? null : x[i], contribution: contributions[i] }))
      .filter((c) => c.contribution !== 0)
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)),
  }
  if (!components.length) return { prediction, shap, lime: null }
  const fit = limeRegression(model.heads.asd, components.length, featurize, options.limeSamples ?? DEFAULT_LIME_SAMPLES, options.seed ?? 1)
  return {
    prediction,
    shap,
    lime: {
      intercept: fit.intercept,
      score: fit.score,
      weights: components
        .map((c, i) => ({ component: c.name, label: c.label, weight: fit.coef[i] }))
        .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
    },
  }
}

export function explainIsaa(answers: Record<number, IsaaAnswer>, ageYears?: number | null, options: ExplainOptions = {}): ClassifierExplanation {
  const hasAge = typeof ageYears === "number" && Number.isFinite(ageYears) && ageYears > 0
  const items = Object.keys(answers).map(Number)
  const components = [
    ...items.map((id) => ({ name: `item_${id}`, label: questionLabel(id) })),
    ...(hasAge ? [{ name: "age", label: "Child's age" }] : []),
  ]
  const featurize = (mask: number[]) => {
    const reduced: Record<number, IsaaAnswer> = {}
    items.forEach((id, i) => { if (mask[i]) reduced[id] = answers[id] })
    return isaaFeatures(reduced, hasAge && mask[items.length] ? ageYears : null)
  }
  return buildExplanation(ISAA_MODEL, isaaFeatures(answers, ageYears), components, featurize, options)
}

type Extraction = Parameters<typeof conversationFeatures>[0]

export function explainConversation(extraction: Extraction, options: ExplainOptions = {}): ClassifierExplanation {
  const components: { name: string; label: string; hide: (e: Extraction) => void }[] = []
  for (const [domain, label] of Object.entries(SCREENING_DOMAIN_LABELS) as [ScreeningDomain, string][]) {
    const evidence = extraction.domains?.[domain]
    if (evidence?.present || (evidence?.age_relevance ?? "unknown") !== "unknown") {
      components.push({
        name: `domain_${domain}`,
        label,
        hide: (e) => { e.domains = { ...e.domains, [domain]: { present: false, strength: "none", indicators: [], age_relevance: "unknown" } } },
      })
    }
  }
  for (const [flag, label] of Object.entries(FLAG_LABELS) as [RedFlag, string][]) {
    if (extraction.red_flags?.[flag]) {
      components.push({ name: `flag_${flag}`, label, hide: (e) => { e.red_flags = { ...e.red_flags, [flag]: false } } })
    }
  }
  const age = extraction.child?.age_months
  if (typeof age === "number" && Number.isFinite(age) && age > 0) {
    components.push({ name: "age", label: "Child's age", hide: (e) => { e.child = { ...e.child, age_months: null } } })
  }
  const featurize = (mask: number[]) => {
    const reduced: Extraction = { ...extraction }
    components.forEach((c, i) => { if (!mask[i]) c.hide(reduced) })
    return conversationFeatures(reduced)
  }
  return buildExplanation(CONVERSATION_MODEL, conversationFeatures(extraction), components, featurize, options)
}
