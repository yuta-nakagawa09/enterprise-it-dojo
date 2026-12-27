"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import type { SimulationCaseCollection } from "@/lib/schemas";
import {
  loadCaseWorkspace,
  saveCaseWorkspace,
  type CaseWorkspaceMap,
} from "@/lib/storage";

const ROLE_FILTERS = [
  "all",
  "ITストラテジスト",
  "ビジネスアナリスト",
  "社内ITコンサルタント",
  "3ロール合同",
] as const;

const DIFF_STYLE: Record<string, string> = {
  Practitioner: "bg-sky-50 text-sky-700 border-sky-200",
  Lead: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Principal: "bg-slate-900 text-white border-slate-900",
};

export function CaseWorkbench({ data }: { data: SimulationCaseCollection }) {
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(
    data.cases[0]?.id ?? "case-a",
  );
  const [workspace, setWorkspace] = useState<CaseWorkspaceMap>({});
  const [revealModel, setRevealModel] = useState<boolean>(false);

  useEffect(() => {
    queueMicrotask(() => {
      setWorkspace(loadCaseWorkspace());
    });
  }, []);

  const filteredCases = useMemo(
    () =>
      data.cases.filter((c) => roleFilter === "all" || c.role === roleFilter),
    [data.cases, roleFilter],
  );

  const activeCase =
    filteredCases.find((c) => c.id === selectedId) ??
    filteredCases[0] ??
    data.cases[0];

  const activeEntry = activeCase
    ? workspace[activeCase.id] ?? { notes: "", scores: {}, updatedAt: "" }
    : { notes: "", scores: {}, updatedAt: "" };

  const activeTotal = data.rubric.reduce(
    (sum, r) => sum + (activeEntry.scores[r.id] ?? 0),
    0,
  );
  const activeMax = data.rubric.reduce((sum, r) => sum + r.maxScore, 0);
  const allCriteriaScored = data.rubric.every(
    (r) => (activeEntry.scores[r.id] ?? -1) >= 0,
  );
  const meetsLeadBar = data.rubric.every(
    (r) => (activeEntry.scores[r.id] ?? 0) >= 4,
  );

  const completedCount = data.cases.filter((c) => {
    const entry = workspace[c.id];
    return entry ? Object.keys(entry.scores).length === data.rubric.length : false;
  }).length;

  const updateCaseEntry = (
    caseId: string,
    updater: (prev: { notes: string; scores: Record<string, number> }) => {
      notes: string;
      scores: Record<string, number>;
    },
  ) => {
    setWorkspace((prevMap) => {
      const current = prevMap[caseId] ?? { notes: "", scores: {}, updatedAt: "" };
      const updated = updater({ notes: current.notes, scores: { ...current.scores } });
      const next: CaseWorkspaceMap = {
        ...prevMap,
        [caseId]: {
          ...updated,
          updatedAt: new Date().toISOString(),
        },
      };
      saveCaseWorkspace(next);
      return next;
    });
  };

  if (!activeCase) return null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <BriefcaseBusiness className="h-3.5 w-3.5" aria-hidden="true" />
              オリジナル実戦シミュレーション（全12ケース）
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              現場シミュレーション演習：12の修羅場ケース
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              回答メモを書き、模範判断の骨子を開いて4観点×5点＝20点満点で自己採点できます（自動保存）。
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
            <p className="text-[11px] font-semibold text-slate-500">
              自己採点完了
            </p>
            <p className="text-2xl font-extrabold text-emerald-700">
              {completedCount} / {data.cases.length}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {ROLE_FILTERS.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                setRoleFilter(role);
                setRevealModel(false);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                roleFilter === role
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {role === "all" ? "全ロール表示" : role}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
        <aside className="space-y-2.5">
          {filteredCases.map((c) => {
            const entry = workspace[c.id];
            const scoreSum = entry
              ? data.rubric.reduce((s, r) => s + (entry.scores[r.id] ?? 0), 0)
              : 0;
            const scoredLen = entry ? Object.keys(entry.scores).length : 0;
            const isSelected = c.id === activeCase.id;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedId(c.id);
                  setRevealModel(false);
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600/20"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold text-slate-900">
                    {c.code}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      DIFF_STYLE[c.difficulty] ?? "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {c.difficulty}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold text-slate-800 line-clamp-2">
                  {c.title}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{c.role}</span>
                  {scoredLen > 0 ? (
                    <span className="font-bold text-emerald-700">
                      {scoreSum}/{activeMax}点
                    </span>
                  ) : (
                    <span>未採点</span>
                  )}
                </div>
              </button>
            );
          })}
        </aside>

        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-900 px-3 py-0.5 font-mono text-xs font-bold text-white">
                {activeCase.code}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                {activeCase.role}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                  DIFF_STYLE[activeCase.difficulty] ?? ""
                }`}
              >
                {activeCase.difficulty}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {activeCase.title}
            </h2>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="mb-2 text-xs font-extrabold tracking-wide text-slate-700 uppercase">
                状況・定量データ
              </h3>
              <MarkdownRenderer content={activeCase.situationMarkdown} />
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-extrabold text-slate-900">
                演習設問
              </h3>
              <ol className="mt-2 space-y-2">
                {activeCase.questions.map((q, i) => (
                  <li
                    key={i}
                    className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-800"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <MarkdownRenderer content={q} />
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="case-notes"
                  className="text-sm font-extrabold text-slate-900"
                >
                  あなたの回答メモ（ブラウザ自動保存）
                </label>
                {activeEntry.notes.length > 0 ? (
                  <span className="text-[11px] font-medium text-emerald-700">
                    {activeEntry.notes.length}文字 保存済
                  </span>
                ) : null}
              </div>
              <textarea
                id="case-notes"
                rows={7}
                value={activeEntry.notes}
                onChange={(e) => {
                  const val = e.target.value;
                  updateCaseEntry(activeCase.id, (prev) => ({
                    ...prev,
                    notes: val,
                  }));
                }}
                placeholder="数値根拠・選択肢比較・初動タイムライン・撤退基準・関係者合意の進め方を自分の言葉で記述してみましょう..."
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-6 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setRevealModel((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  revealModel
                    ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {revealModel ? (
                  <>
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    模範判断の骨子を隠す
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    模範判断の骨子を表示する
                  </>
                )}
              </button>

              {revealModel ? (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <h3 className="text-xs font-extrabold text-emerald-900">
                    模範判断の骨子
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {activeCase.modelAnswerPoints.map((pt, i) => (
                      <li
                        key={i}
                        className="rounded-lg bg-white/90 p-3 text-xs leading-6 text-slate-800 shadow-2xs"
                      >
                        <MarkdownRenderer content={pt} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  自己採点チェックリスト（4観点 × 5点 ＝ {activeMax}点満点）
                </h3>
                <p className="text-xs text-slate-500">
                  Lead水準の目安：全4観点でそれぞれ4点以上（合計16点以上）
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-slate-900">
                    {activeTotal} / {activeMax}点
                  </p>
                  {allCriteriaScored ? (
                    <p
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        meetsLeadBar ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {meetsLeadBar ? "Lead水準クリア" : "補強ポイントあり"}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateCaseEntry(activeCase.id, (prev) => ({
                      ...prev,
                      scores: {},
                    }))
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  title="採点をリセット"
                  aria-label="採点をリセット"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {data.rubric.map((criterion) => {
                const currentScore = activeEntry.scores[criterion.id];
                return (
                  <div
                    key={criterion.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-900">
                        {criterion.label}
                      </p>
                      <span className="text-xs font-bold text-emerald-700">
                        {currentScore !== undefined
                          ? `${currentScore} / ${criterion.maxScore}点`
                          : "未採点"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-5 text-slate-600">
                      {criterion.description}
                    </p>
                    <div className="mt-3 flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() =>
                            updateCaseEntry(activeCase.id, (prev) => ({
                              ...prev,
                              scores: { ...prev.scores, [criterion.id]: score },
                            }))
                          }
                          className={`flex-1 rounded-lg border py-1.5 text-xs font-bold transition ${
                            currentScore === score
                              ? score >= 4
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
