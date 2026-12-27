"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Play,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { DeepExplanationPanel } from "@/components/DeepExplanationPanel";
import {
  computeItemScore,
  computeStudySummary,
  filterStudyQuestions,
  type QuizItem,
  type StudyOrder,
  type StudyRecordsMap,
  type StudyScope,
  type StudyStatusFilter,
} from "@/lib/quiz-engine";
import {
  DomainIdSchema,
  type Difficulty,
  type DomainId,
  type QuestionBank,
} from "@/lib/schemas";
import {
  clearStudyRecords,
  loadStudyRecords,
  loadWeakIds,
  saveStudyRecords,
  saveWeakIds,
} from "@/lib/storage";

const KEYS = ["A", "B", "C", "D"] as const;
const LIKERT_OPTIONS = [
  { val: 1, label: "1: まったく当てはまらない" },
  { val: 2, label: "2: あまり当てはまらない" },
  { val: 3, label: "3: どちらともいえない" },
  { val: 4, label: "4: やや当てはまる" },
  { val: 5, label: "5: 非常に当てはまる" },
] as const;

export function StudyApp({ bank }: { bank: QuestionBank }) {
  const searchParams = useSearchParams();
  const initialDomainParam = searchParams.get("domain");
  const parsedInitialDomain = DomainIdSchema.safeParse(initialDomainParam);

  const [records, setRecords] = useState<StudyRecordsMap>({});
  const [scope, setScope] = useState<StudyScope>("all_220");
  const [domain, setDomain] = useState<"all" | DomainId>(
    parsedInitialDomain.success ? parsedInitialDomain.data : "all",
  );
  const [difficulty, setDifficulty] = useState<"all" | Difficulty>("all");
  const [status, setStatus] = useState<StudyStatusFilter>("all");
  const [order, setOrder] = useState<StudyOrder>("seq");
  const [query, setQuery] = useState("");

  const [sessionItems, setSessionItems] = useState<QuizItem[] | null>(null);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, number>>({});
  const [palCollapsed, setPalCollapsed] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setRecords(loadStudyRecords());
    });
  }, []);

  const summary = useMemo(
    () => computeStudySummary(bank, records),
    [bank, records],
  );

  const filteredPreview = useMemo(
    () =>
      filterStudyQuestions(
        bank,
        { scope, domain, difficulty, status, order: "seq", q: query },
        records,
      ),
    [bank, scope, domain, difficulty, status, query, records],
  );

  const startSession = (resume: boolean) => {
    const items = filterStudyQuestions(
      bank,
      { scope, domain, difficulty, status, order, q: query },
      records,
    );
    if (items.length === 0) return;

    let startIdx = 0;
    if (resume) {
      const firstOpen = items.findIndex((item) => {
        const rec = records[item.id];
        if (!rec || rec.attempts === 0) return true;
        return item.type !== "apt" && !rec.mastered && (rec.lastScore ?? 0) < 4;
      });
      if (firstOpen >= 0) startIdx = firstOpen;
    }

    setSessionItems(items);
    setSessionIdx(startIdx);
    setSessionAnswers({});
    setPalCollapsed(false);
  };

  const handleResetProgress = () => {
    if (
      window.confirm(
        "全問学習モードの習得状態・ブックマークをすべて初期化しますか？（診断履歴は保持されます）",
      )
    ) {
      clearStudyRecords();
      setRecords({});
      setSessionItems(null);
      setSessionAnswers({});
    }
  };

  const activeItem = sessionItems?.[sessionIdx];

  const handleAnswer = (item: QuizItem, choice: number) => {
    setSessionAnswers((prev) => ({ ...prev, [item.id]: choice }));
    const score = item.type === "apt" ? 4 : computeItemScore(item, choice);

    setRecords((prevMap) => {
      const prev = prevMap[item.id] ?? {
        lastScore: null,
        bestScore: -1,
        attempts: 0,
        mastered: false,
        bookmarked: false,
        lastChoice: null,
      };
      const mastered =
        item.type === "apt"
          ? true
          : score === 0
            ? false
            : score === 4
              ? true
              : prev.mastered;
      const next: StudyRecordsMap = {
        ...prevMap,
        [item.id]: {
          lastScore: score,
          bestScore: Math.max(prev.bestScore, score),
          attempts: prev.attempts + 1,
          mastered,
          bookmarked: prev.bookmarked,
          lastChoice: choice,
        },
      };
      saveStudyRecords(next);
      return next;
    });

    if (item.type !== "apt") {
      const weak = new Set(loadWeakIds());
      if (score < 4) weak.add(item.id);
      else weak.delete(item.id);
      saveWeakIds(Array.from(weak));
    }
  };

  const toggleBookmark = (itemId: string) => {
    setRecords((prevMap) => {
      const prev = prevMap[itemId] ?? {
        lastScore: null,
        bestScore: -1,
        attempts: 0,
        mastered: false,
        bookmarked: false,
        lastChoice: null,
      };
      const next: StudyRecordsMap = {
        ...prevMap,
        [itemId]: { ...prev, bookmarked: !prev.bookmarked },
      };
      saveStudyRecords(next);
      return next;
    });
  };

  const toggleMastered = (itemId: string) => {
    setRecords((prevMap) => {
      const prev = prevMap[itemId] ?? {
        lastScore: null,
        bestScore: -1,
        attempts: 0,
        mastered: false,
        bookmarked: false,
        lastChoice: null,
      };
      const next: StudyRecordsMap = {
        ...prevMap,
        [itemId]: { ...prev, mastered: !prev.mastered },
      };
      saveStudyRecords(next);
      return next;
    });
  };

  if (sessionItems && activeItem) {
    const rec = records[activeItem.id];
    const chosen = sessionAnswers[activeItem.id];
    const isGraded = activeItem.type !== "apt";
    const pct = Math.round(((sessionIdx + 1) / sessionItems.length) * 100);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSessionItems(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              フィルタ画面へ
            </button>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              全問学習スタジオ（{sessionIdx + 1} / {sessionItems.length}）
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleBookmark(activeItem.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                rec?.bookmarked
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${rec?.bookmarked ? "fill-amber-400 text-amber-500" : ""}`}
                aria-hidden="true"
              />
              {rec?.bookmarked ? "ブックマーク済" : "★ブックマーク"}
            </button>
            {isGraded ? (
              <button
                type="button"
                onClick={() => toggleMastered(activeItem.id)}
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  rec?.mastered
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {rec?.mastered ? "習得済" : "習得済にする"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
              {activeItem.id}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {activeItem.type === "sjt"
                ? "SJTシナリオ"
                : activeItem.type === "quant"
                  ? "定量・データ読解"
                  : "行動適性"}
            </span>
            {activeItem.type !== "apt" ? (
              <>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                  {activeItem.domain_label}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  {activeItem.difficulty}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  重点ロール：{activeItem.role_focus}
                </span>
              </>
            ) : (
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                {activeItem.role}
              </span>
            )}
          </div>

          {activeItem.type === "sjt" ? (
            <>
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                <span className="mr-1.5 font-bold text-slate-900">【状況】</span>
                {activeItem.scenario}
              </div>
              <h2 className="mt-4 text-base font-extrabold text-slate-900 sm:text-lg">
                {activeItem.question}
              </h2>
              <div className="mt-4 space-y-2.5">
                {activeItem.options.map((opt, idx) => {
                  const isSelected = chosen === idx;
                  const showStyle =
                    chosen !== undefined
                      ? opt.score === 4
                        ? "border-emerald-500 bg-emerald-50"
                        : isSelected && opt.score === 0
                          ? "border-rose-500 bg-rose-50"
                          : isSelected
                            ? "border-slate-900 bg-slate-50"
                            : "border-slate-200 bg-white opacity-80"
                      : "border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/30";
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswer(activeItem, idx)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${showStyle}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {KEYS[idx] ?? idx + 1}
                      </span>
                      <span className="leading-6 text-slate-800">{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : activeItem.type === "quant" ? (
            <>
              <h2 className="mt-4 text-base font-extrabold leading-7 text-slate-900 sm:text-lg">
                {activeItem.question}
              </h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {activeItem.options.map((opt, idx) => {
                  const isSelected = chosen === idx;
                  const isCorrect = idx === activeItem.answer_index;
                  const showStyle =
                    chosen !== undefined
                      ? isCorrect
                        ? "border-emerald-500 bg-emerald-50"
                        : isSelected
                          ? "border-rose-500 bg-rose-50"
                          : "border-slate-200 bg-white opacity-80"
                      : "border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/30";
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswer(activeItem, idx)}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left text-sm font-semibold transition ${showStyle}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {KEYS[idx] ?? idx + 1}
                      </span>
                      <span className="text-slate-900">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-base font-extrabold leading-7 text-slate-900 sm:text-lg">
                {activeItem.text}
              </h2>
              <div className="mt-4 grid gap-2 sm:grid-cols-5">
                {LIKERT_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => handleAnswer(activeItem, opt.val)}
                    className={`rounded-xl border px-3 py-3 text-center text-xs font-bold transition ${
                      chosen === opt.val
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {chosen !== undefined ? (
            <>
              <DeepExplanationPanel item={activeItem} chosen={chosen} />
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSessionAnswers((prev) => {
                      const next = { ...prev };
                      delete next[activeItem.id];
                      return next;
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  この問題を解き直す
                </button>
              </div>
            </>
          ) : null}

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={sessionIdx === 0}
              onClick={() => setSessionIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              前の問題
            </button>
            <span className="text-xs font-semibold text-slate-500">
              回答済 {Object.keys(sessionAnswers).length} / {sessionItems.length}
            </span>
            <button
              type="button"
              disabled={sessionIdx >= sessionItems.length - 1}
              onClick={() =>
                setSessionIdx((i) => Math.min(sessionItems.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              次の問題
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-slate-800">
              問題ジャンプ一覧（{sessionItems.length}問）
            </p>
            <button
              type="button"
              onClick={() => setPalCollapsed((c) => !c)}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {palCollapsed ? "一覧を表示する" : "一覧を折りたたむ"}
            </button>
          </div>
          {!palCollapsed ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {sessionItems.map((it, i) => {
                const r = records[it.id];
                const isCurrent = i === sessionIdx;
                let color = "border-slate-200 bg-white text-slate-600";
                if (r && r.attempts > 0) {
                  if (it.type === "apt" || r.mastered || r.lastScore === 4) {
                    color = "border-emerald-300 bg-emerald-50 text-emerald-800";
                  } else if (r.lastScore === 0) {
                    color = "border-rose-300 bg-rose-50 text-rose-800";
                  } else {
                    color = "border-amber-300 bg-amber-50 text-amber-800";
                  }
                }
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setSessionIdx(i)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold transition ${color} ${
                      isCurrent ? "ring-2 ring-slate-900" : ""
                    }`}
                  >
                    {i + 1}
                    {r?.bookmarked ? "★" : ""}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              全問学習スタジオ（250項目対応）
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              全250問 体系学習＆深掘り解説
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              SJT160問＋定量読解60問＋適性30問を5軸フィルタとキーワードで絞り込み。回答ごとに全4選択肢比較・計算式・会議の一言を即表示します。
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetProgress}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            学習進捗をリセット
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
            習得済：{summary.mastered} / {summary.totalGraded}問（{summary.masteryPct}%）
          </span>
          <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-rose-800">
            要復習：{summary.review + summary.ng}問
            {summary.ng > 0 ? `（うち0点NG ${summary.ng}問）` : ""}
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-slate-700">
            未学習：{summary.unseen}問
          </span>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-800">
            ★ブックマーク：{summary.bookmarked}問
          </span>
        </div>

        <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="bg-emerald-500 transition-all"
            style={{
              width: `${(summary.mastered / summary.totalGraded) * 100}%`,
            }}
          />
          <div
            className="bg-amber-400 transition-all"
            style={{
              width: `${(summary.review / summary.totalGraded) * 100}%`,
            }}
          />
          <div
            className="bg-rose-500 transition-all"
            style={{
              width: `${(summary.ng / summary.totalGraded) * 100}%`,
            }}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-extrabold text-slate-900">
          出題フィルタ設定
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="st-scope"
              className="text-xs font-bold text-slate-700"
            >
              出題対象
            </label>
            <select
              id="st-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as StudyScope)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="all_220">全220問（SJT＋定量）</option>
              <option value="all_250">全250問（適性30含む）</option>
              <option value="sjt_160">SJTシナリオのみ（160問）</option>
              <option value="quant_60">定量・データ読解のみ（60問）</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="st-domain"
              className="text-xs font-bold text-slate-700"
            >
              ドメイン
            </label>
            <select
              id="st-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as "all" | DomainId)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="all">全ドメイン（A〜E）</option>
              {bank.meta.domains.map((d, i) => (
                <option key={d.id} value={d.id}>
                  {String.fromCharCode(65 + i)}: {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="st-diff"
              className="text-xs font-bold text-slate-700"
            >
              難易度
            </label>
            <select
              id="st-diff"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "all" | Difficulty)
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="all">すべて</option>
              <option value="Practitioner">Practitioner</option>
              <option value="Lead">Lead</option>
              <option value="Principal">Principal</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="st-status"
              className="text-xs font-bold text-slate-700"
            >
              学習状態
            </label>
            <select
              id="st-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as StudyStatusFilter)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="all">すべて</option>
              <option value="unseen">未学習のみ</option>
              <option value="review">要復習（1〜2点・0点）</option>
              <option value="ng">0点NGのみ</option>
              <option value="bookmarked">★ブックマークのみ</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="st-order"
              className="text-xs font-bold text-slate-700"
            >
              出題順
            </label>
            <select
              id="st-order"
              value={order}
              onChange={(e) => setOrder(e.target.value as StudyOrder)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="seq">ID順（体系的に走破）</option>
              <option value="rand">ランダム</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="キーワードで絞り込み（例：ROIC, RAG, 偽装請負, TSA）"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <p className="text-xs font-bold text-slate-700">
            一致問題数：
            <span className="ml-1 text-base text-emerald-700">
              {filteredPreview.length}問
            </span>
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={filteredPreview.length === 0}
            onClick={() => startSession(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            続きから再開する
          </button>
          <button
            type="button"
            disabled={filteredPreview.length === 0}
            onClick={() => startSession(false)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            最初から学習する
          </button>
        </div>
      </section>
    </div>
  );
}
