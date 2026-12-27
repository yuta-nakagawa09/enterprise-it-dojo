import type { ExamineeProfile, StudyRecordsMap } from "./quiz-engine";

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

const KEYS = {
  history: "it_dojo_history_v1",
  weak: "it_dojo_weak_v1",
  study: "it_dojo_study_v1",
  cases: "it_dojo_cases_v1",
  profile: "it_dojo_profile_v1",
} as const;

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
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
  const data = safeReadJson<unknown>(KEYS.history, []);
  return Array.isArray(data) ? (data as HistoryEntry[]) : [];
}

export function saveHistory(entries: HistoryEntry[]): void {
  safeWriteJson(KEYS.history, entries.slice(0, 50));
}

export function loadWeakIds(): string[] {
  const data = safeReadJson<unknown>(KEYS.weak, []);
  if (!Array.isArray(data)) return [];
  return Array.from(
    new Set(data.filter((item): item is string => typeof item === "string")),
  );
}

export function saveWeakIds(ids: string[]): void {
  safeWriteJson(KEYS.weak, Array.from(new Set(ids)));
}

export function loadStudyRecords(): StudyRecordsMap {
  const data = safeReadJson<unknown>(KEYS.study, {});
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  return data as StudyRecordsMap;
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
  const data = safeReadJson<unknown>(KEYS.cases, {});
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  return data as CaseWorkspaceMap;
}

export function saveCaseWorkspace(map: CaseWorkspaceMap): void {
  safeWriteJson(KEYS.cases, map);
}

export function loadProfile(): ExamineeProfile {
  const fallback: ExamineeProfile = {
    name: "",
    dept: "",
    role: "ITストラテジスト",
    refScore: "",
  };
  const data = safeReadJson<unknown>(KEYS.profile, fallback);
  if (!data || typeof data !== "object" || Array.isArray(data)) return fallback;
  const obj = data as Partial<ExamineeProfile>;
  return {
    name: typeof obj.name === "string" ? obj.name : "",
    dept: typeof obj.dept === "string" ? obj.dept : "",
    role: typeof obj.role === "string" ? obj.role : "ITストラテジスト",
    refScore: typeof obj.refScore === "string" ? obj.refScore : "",
  };
}

export function saveProfile(profile: ExamineeProfile): void {
  safeWriteJson(KEYS.profile, profile);
}
