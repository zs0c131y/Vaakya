import "server-only"

// Scores sessions with the gradient-boosted models trained in ml/ (see ml/README.md).
// The models are a proof of concept trained on simulated data: their output is a review aid
// for clinicians, not a diagnosis, and must not be shown to caregivers.
import type { IsaaAnswer } from "@/lib/isaa"
import { conversationFeatures, isaaFeatures } from "./features"
import conversationModel from "./models/conversation.json"
import isaaModel from "./models/isaa.json"

type Tree = { f: number[]; t: number[]; l: number[]; r: number[]; m: number[]; v: number[] }
type BinaryHead = { type: "binary"; baseline: number; trees: Tree[]; calibration: { a: number; b: number } }
type MulticlassHead = { type: "multiclass"; classes: string[]; baseline: number[]; trees: Tree[][]; calibration: { temperature: number } }

export type ClassifierModel = {
  schema_version: "vaakya.classifier_model.v1"
  model_id: string
  kind: "isaa_questionnaire" | "conversational"
  features: string[]
  thresholds: { screen: number; balanced: number }
  heads: { asd: BinaryHead; referral: BinaryHead; severity: MulticlassHead }
}

export type SeverityClass = "none" | "mild" | "moderate" | "severe"

export type ClassifierPrediction = {
  modelId: string
  autismProbability: number
  referralProbability: number
  severity: Record<SeverityClass, number>
  likelySeverity: SeverityClass
  // "review" when the autism probability reaches the screening threshold (tuned for about 90%
  // sensitivity on held-out data), "balanced" when it also clears the stricter balanced threshold.
  flag: "none" | "review" | "balanced"
}

function walk(tree: Tree, x: number[]): number {
  let node = 0
  while (tree.f[node] !== -1) {
    const value = x[tree.f[node]]
    if (Number.isNaN(value)) node = tree.m[node] ? tree.l[node] : tree.r[node]
    else node = value <= tree.t[node] ? tree.l[node] : tree.r[node]
  }
  return tree.v[node]
}

export function binaryProbability(head: BinaryHead, x: number[]): number {
  let raw = head.baseline
  for (const tree of head.trees) raw += walk(tree, x)
  return 1 / (1 + Math.exp(-(head.calibration.a * raw + head.calibration.b)))
}

export function multiclassProbabilities(head: MulticlassHead, x: number[]): number[] {
  const raw = [...head.baseline]
  for (const iteration of head.trees) iteration.forEach((tree, k) => { raw[k] += walk(tree, x) })
  const scaled = raw.map((value) => value / head.calibration.temperature)
  const top = Math.max(...scaled)
  const exp = scaled.map((value) => Math.exp(value - top))
  const sum = exp.reduce((a, b) => a + b, 0)
  return exp.map((value) => value / sum)
}

export function predictWithModel(model: ClassifierModel, x: number[]): ClassifierPrediction {
  if (x.length !== model.features.length) {
    throw new Error(`Expected ${model.features.length} features, received ${x.length}.`)
  }
  const autismProbability = binaryProbability(model.heads.asd, x)
  const severityProbabilities = multiclassProbabilities(model.heads.severity, x)
  const classes = model.heads.severity.classes as SeverityClass[]
  const severity = Object.fromEntries(classes.map((name, i) => [name, severityProbabilities[i]])) as Record<SeverityClass, number>
  const likelySeverity = classes[severityProbabilities.indexOf(Math.max(...severityProbabilities))]
  return {
    modelId: model.model_id,
    autismProbability,
    referralProbability: binaryProbability(model.heads.referral, x),
    severity,
    likelySeverity,
    flag: autismProbability >= model.thresholds.balanced ? "balanced" : autismProbability >= model.thresholds.screen ? "review" : "none",
  }
}

export const ISAA_MODEL = isaaModel as unknown as ClassifierModel
export const CONVERSATION_MODEL = conversationModel as unknown as ClassifierModel

export function predictIsaa(answers: Record<number, IsaaAnswer>, ageYears?: number | null): ClassifierPrediction {
  return predictWithModel(ISAA_MODEL, isaaFeatures(answers, ageYears))
}

export function predictConversation(extraction: Parameters<typeof conversationFeatures>[0]): ClassifierPrediction {
  return predictWithModel(CONVERSATION_MODEL, conversationFeatures(extraction))
}
