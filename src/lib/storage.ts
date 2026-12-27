import { z } from "zod";
import type { StudyRecordsMap } from "./quiz-engine";

export interface HistoryEntry {
  date: string;
  name: string;
  dept: string;
  modeLabel: string;
  pct: number | null;
  earned: number;
  max: number;
  rank: string;
  ngCount: number | null;
  refScore: string;
}

export interface CaseWorkspaceEntry {
  notes: string;
  scores: Record<string, number>;
  updatedAt: string;
}

export type CaseWorkspaceMap = Record<string, CaseWorkspaceEntry>;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_HISTORY_ENTRIES = 50;
const MAX_WEAK_IDS = 500;
const MAX_STUDY_RECORDS = 500;
const MAX_CASE_ENTRIES = 50;
const MAX_CASE_NOTE_LENGTH = 20_000;

const HistoryEntrySchema = z.object({
  date: z.string().max(64),
  name: z.string().max(120).default(""),
  dept: z.string().max(120).default(""),
  modeLabel: z.string().max(160),
  pct: z.number().min(0).max(100).nullable(),
  earned: z.number().min(0).max(10_000),
  max: z.number().min(0).max(10_000),
  rank: z.string().max(80),
  ngCount: z.number().int().min(0).max(1_000).nullable(),
  refScore: z.string().max(40).default(""),
});

const StudyRecordSchema = z.object({
  lastScore: z.number().min(0).max(5).nullable(),
  bestScore: z.number().min(-1).max(5),
  attempts: z.number().int().min(0).max(10_000),
  mastered: z.boolean(),
  bookmarked: z.boolean(),
  lastChoice: z.number().int().min(0).max(5).nullable(),
});

const CaseWorkspaceEntrySchema = z.object({
  notes: z.string().max(MAX_CASE_NOTE_LENGTH),
  scores: z.record(z.string().max(64), z.number().min(0).max(10)),
  updatedAt: z.string().max(64),
});

const KEYS = {
  history: "it_dojo_history_v1",
  weak: "it_dojo_weak_v1",
  study: "it_dojo_study_v1",
  cases: "it_dojo_cases_v1",
} as const;

function isSafeRecordKey(key: string): boolean {
  return (
    key.length > 0 &&
    key.length <= 64 &&
    !FORBIDDEN_KEYS.has(key) &&
    /^[a-zA-Z0-9_-]+$/.test(key)
  );
}

function safeReadJson(key: string): unknown {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw || raw.length > 512_000) return undefined;
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadHistory(): HistoryEntry[] {
  const data = safeReadJson(KEYS.history);
  if (!Array.isArray(data)) return [];
  const results: HistoryEntry[] = [];
  for (const item of data) {
    if (results.length >= MAX_HISTORY_ENTRIES) break;
    const parsed = HistoryEntrySchema.safeParse(item);
    if (parsed.success) {
      results.push(parsed.data);
    }
  }
  return results;
}

export function saveHistory(entries: HistoryEntry[]): void {
  safeWriteJson(KEYS.history, entries.slice(0, MAX_HISTORY_ENTRIES));
}

export function loadWeakIds(): string[] {
  const data = safeReadJson(KEYS.weak);
  if (!Array.isArray(data)) return [];
  const unique = new Set<string>();
  for (const item of data) {
    if (unique.size >= MAX_WEAK_IDS) break;
    if (typeof item === "string" && isSafeRecordKey(item)) {
      unique.add(item);
    }
  }
  return Array.from(unique);
}

export function saveWeakIds(ids: string[]): void {
  const sanitized = Array.from(
    new Set(ids.filter((id) => isSafeRecordKey(id))),
  ).slice(0, MAX_WEAK_IDS);
  safeWriteJson(KEYS.weak, sanitized);
}

export function loadStudyRecords(): StudyRecordsMap {
  const data = safeReadJson(KEYS.study);
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  const result: StudyRecordsMap = {};
  let count = 0;
  for (const [key, value] of Object.entries(data)) {
    if (count >= MAX_STUDY_RECORDS) break;
    if (!isSafeRecordKey(key)) continue;
    const parsed = StudyRecordSchema.safeParse(value);
    if (parsed.success) {
      result[key] = parsed.data;
      count += 1;
    }
  }
  return result;
}

export function saveStudyRecords(records: StudyRecordsMap): void {
  safeWriteJson(KEYS.study, records);
}

export function clearStudyRecords(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEYS.study);
  } catch {
    // Ignore
  }
}

export function clearAssessmentHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEYS.history);
    window.localStorage.removeItem(KEYS.weak);
  } catch {
    // Ignore
  }
}

export function loadCaseWorkspace(): CaseWorkspaceMap {
  const data = safeReadJson(KEYS.cases);
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  const result: CaseWorkspaceMap = {};
  let count = 0;
  for (const [key, value] of Object.entries(data)) {
    if (count >= MAX_CASE_ENTRIES) break;
    if (!isSafeRecordKey(key)) continue;
    const parsed = CaseWorkspaceEntrySchema.safeParse(value);
    if (!parsed.success) continue;
    const safeScores: Record<string, number> = {};
    for (const [scoreKey, scoreVal] of Object.entries(parsed.data.scores)) {
      if (isSafeRecordKey(scoreKey)) {
        safeScores[scoreKey] = scoreVal;
      }
    }
    result[key] = {
      notes: parsed.data.notes,
      scores: safeScores,
      updatedAt: parsed.data.updatedAt,
    };
    count += 1;
  }
  return result;
}

export function saveCaseWorkspace(map: CaseWorkspaceMap): void {
  safeWriteJson(KEYS.cases, map);
}
