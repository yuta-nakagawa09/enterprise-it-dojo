"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  History,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { DeepExplanationPanel } from "@/components/DeepExplanationPanel";
import { RadarChart } from "@/components/RadarChart";
import {
  buildAssessmentSession,
  generateResultCsv,
  getAssessmentModeLabel,
  scoreAssessment,
  type AssessmentMode,
  type AssessmentResult,
  type ExamineeProfile,
  type QuizItem,
} from "@/lib/quiz-engine";
import type { QuestionBank, Role } from "@/lib/schemas";
import {
  clearAssessmentHistory,
  loadHistory,
  loadProfile,
  loadWeakIds,
  saveHistory,
  saveProfile,
  saveWeakIds,
  type HistoryEntry,
} from "@/lib/storage";

const KEYS = ["A", "B", "C", "D"] as const;
const ROLES: readonly Role[] = [
  "ITストラテジスト",
  "ビジネスアナリスト",
  "社内ITコンサルタント",
];
const LIKERT = [
  { val: 1, label: "1: 全く違う" },
  { val: 2, label: "2: あまり違う" },
  { val: 3, label: "3: どちらでもない" },
  { val: 4, label: "4: やや当てはまる" },
  { val: 5, label: "5: 非常に当てはまる" },
] as const;

type ViewState = "home" | "quiz" | "result";

export function AssessmentApp({ bank }: { bank: QuestionBank }) {
  const searchParams = useSearchParams();
  const [view, setView] = useState<ViewState>("home");
  const [profile, setProfile] = useState<ExamineeProfile>({
    name: "",
    dept: "",
    role: "ITストラテジスト",
    refScore: "",
  });
  const [feedbackMode, setFeedbackMode] = useState<"instant" | "end">("instant");
  const [domFull, setDomFull] = useState(false);
  const [weakIds, setWeakIds] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [modeLabel, setModeLabel] = useState("");
  const [items, setItems] = useState<QuizItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [palCollapsed, setPalCollapsed] = useState(false);
  const [result, setResult] = useState<AssessmentResult | null>(null);

  useEffect(() => {
    const queryMode = searchParams.get("mode");
    queueMicrotask(() => {
      const currentWeak = loadWeakIds();
      setProfile(loadProfile());
      setWeakIds(currentWeak);
      setHistory(loadHistory());
      if (queryMode === "weak" && currentWeak.length > 0) {
        setModeLabel(getAssessmentModeLabel(bank, "weak", false));
        setItems(
          buildAssessmentSession(bank, "weak", { weakIds: currentWeak }),
        );
        setIdx(0);
        setAnswers({});
        setView("quiz");
      }
    });
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateProfile = (patch: Partial<ExamineeProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveProfile(next);
      return next;
    });
  };

  const startMode = (mode: AssessmentMode) => {
    const currentWeak = loadWeakIds();
    const session = buildAssessmentSession(bank, mode, {
      domFull,
      weakIds: currentWeak,
    });
    if (session.length === 0) {
      window.alert(
        "現在、弱点プールに問題がありません。まずは総合診断やフル模試を受験してください。",
      );
      return;
    }
    setModeLabel(getAssessmentModeLabel(bank, mode, domFull));
    setItems(session);
    setIdx(0);
    setAnswers({});
    setPalCollapsed(false);
    setResult(null);
    setView("quiz");
  };

  const handleFinish = () => {
    const answeredCount = Object.keys(answers).length;
    const unans = items.length - answeredCount;
    if (
      unans > 0 &&
      !window.confirm(`未回答が ${unans} 問あります。このまま採点しますか？`)
    ) {
      return;
    }

    const res = scoreAssessment(items, answers, bank.meta, profile, modeLabel);

    const nextWeak = new Set(loadWeakIds());
    for (const r of res.reviewItems) {
      if (r.earned < 4) nextWeak.add(r.item.id);
      else nextWeak.delete(r.item.id);
    }
    const weakArr = Array.from(nextWeak);
    saveWeakIds(weakArr);
    setWeakIds(weakArr);

    const entry: HistoryEntry = {
      date: res.date,
      name: res.name,
      dept: res.dept,
      modeLabel: res.modeLabel,
      pct: res.pct,
      earned: res.totalEarned,
      max: res.totalMax,
      rank: res.rank,
      ngCount: res.ngCount,
      refScore: res.refScore,
    };
    const nextHist = [entry, ...loadHistory()].slice(0, 50);
    saveHistory(nextHist);
    setHistory(nextHist);

    setResult(res);
    setView("result");
  };

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCsv = () => {
    if (!result) return;
    const csv = generateResultCsv(result);
    triggerDownload(
      `${result.dateOnly.replaceAll("-", "")}_${result.name}_実戦診断結果.csv`,
      csv,
      "text/csv;charset=utf-8;",
    );
  };

  const downloadJson = () => {
    if (!result) return;
    triggerDownload(
      `${result.dateOnly.replaceAll("-", "")}_${result.name}_実戦診断結果.json`,
      JSON.stringify(result, null, 2),
      "application/json;charset=utf-8;",
    );
  };

  if (view === "quiz") {
    const activeItem = items[idx];
    if (!activeItem) return null;
    const chosen = answers[activeItem.id];
    const progressPct = Math.round(((idx + 1) / items.length) * 100);
    const showInstant = feedbackMode === "instant" && chosen !== undefined;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (window.confirm("中断してモード選択へ戻りますか？")) {
                  setView("home");
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              中断
            </button>
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
              {modeLabel}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-600">
              {idx + 1} / {items.length}問（回答済 {Object.keys(answers).length}）
            </span>
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              採点して結果表示
            </button>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
              {activeItem.id}
            </span>
            {activeItem.type !== "apt" ? (
              <>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                  {activeItem.domain_label}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  {activeItem.difficulty}
                </span>
              </>
            ) : (
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                行動適性診断（{activeItem.role}）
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
                {activeItem.options.map((opt, i) => {
                  const selected = chosen === i;
                  const cls = showInstant
                    ? opt.score === 4
                      ? "border-emerald-500 bg-emerald-50"
                      : selected && opt.score === 0
                        ? "border-rose-500 bg-rose-50"
                        : selected
                          ? "border-slate-900 bg-slate-50"
                          : "border-slate-200 bg-white opacity-80"
                    : selected
                      ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600/20"
                      : "border-slate-200 bg-white hover:border-slate-400";
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [activeItem.id]: i }))
                      }
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${cls}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {KEYS[i] ?? i + 1}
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
                {activeItem.options.map((opt, i) => {
                  const selected = chosen === i;
                  const isCorrect = i === activeItem.answer_index;
                  const cls = showInstant
                    ? isCorrect
                      ? "border-emerald-500 bg-emerald-50"
                      : selected
                        ? "border-rose-500 bg-rose-50"
                        : "border-slate-200 bg-white opacity-80"
                    : selected
                      ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600/20"
                      : "border-slate-200 bg-white hover:border-slate-400";
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [activeItem.id]: i }))
                      }
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left text-sm font-semibold transition ${cls}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {KEYS[i] ?? i + 1}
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
                {LIKERT.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [activeItem.id]: opt.val,
                      }))
                    }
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

          {showInstant ? (
            <DeepExplanationPanel item={activeItem} chosen={chosen} />
          ) : null}

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              前の問題
            </button>
            {idx < items.length - 1 ? (
              <button
                type="button"
                onClick={() => setIdx((i) => Math.min(items.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                次の問題
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                採点して結果を見る
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-slate-800">
              出題パレット（{items.length}問）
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
              {items.map((it, i) => {
                const answered = answers[it.id] !== undefined;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold ${
                      answered
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-500"
                    } ${i === idx ? "ring-2 ring-slate-900" : ""}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (view === "result" && result) {
    const ngItems = result.reviewItems.filter(
      (r) => r.item.type === "sjt" && r.choice !== undefined && r.earned === 0,
    );
    const domainList = Object.values(result.domStats);

    return (
      <div className="space-y-6">
        <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-emerald-400">
                アセスメント結果レポート
              </p>
              <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                {result.modeLabel}
              </h1>
              <p className="mt-1 text-xs text-slate-300">
                {result.date} ｜ {result.name}（{result.dept}）
                {result.refScore ? ` ｜ 版A参考値：${result.refScore}%` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                CSV出力（21列）
              </button>
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                JSON出力
              </button>
              <button
                type="button"
                onClick={() => setView("home")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                別のテストを受ける
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-[11px] text-slate-400">総合実戦スコア</p>
              <p className="mt-1 text-3xl font-extrabold">
                {result.pct !== null ? `${result.pct}%` : "-"}
              </p>
              <p className="text-xs text-slate-400">
                {result.totalMax > 0
                  ? `${result.totalEarned} / ${result.totalMax} 点`
                  : "適性診断のみ"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-[11px] text-slate-400">キャリアランク</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-400">
                {result.rank}
              </p>
              <p className="text-xs text-slate-400">{result.rankName}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-[11px] text-slate-400">0点NG選択数</p>
              <p
                className={`mt-1 text-3xl font-extrabold ${
                  (result.ngCount ?? 0) >= 3
                    ? "text-rose-400"
                    : (result.ngCount ?? 0) > 0
                      ? "text-amber-400"
                      : "text-emerald-400"
                }`}
              >
                {result.ngCount !== null ? `${result.ngCount}件` : "-"}
              </p>
              <p className="text-xs text-slate-400">3件以上は要レビュー</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-[11px] text-slate-400">上位行動志向ロール</p>
              <p className="mt-1 text-lg font-extrabold text-sky-300">
                {result.topAptRole}
              </p>
              <p className="text-xs text-slate-400">
                {result.hasApt ? "3ロール適性診断より" : "今回は適性測定なし"}
              </p>
            </div>
          </div>
        </section>

        {ngItems.length > 0 ? (
          <section className="rounded-2xl border border-rose-300 bg-rose-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-rose-900">
              <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
              危険な悪習慣アラート（0点NG選択：{ngItems.length}件）
            </h2>
            <p className="mt-1 text-xs text-rose-800">
              {ngItems.length >= 3
                ? "3件以上のNG選択が検出されました。重大炎上・ガバナンス事故リスクがあるため、昇格前または案件アサイン前の個別レビューを推奨します。"
                : "該当問題のフィードバックと最適解を比較し、弱点克服モードで再挑戦してください。"}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ngItems.map((r) => (
                <span
                  key={r.item.id}
                  className="rounded-full border border-rose-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-rose-800"
                >
                  {r.item.id} · {r.item.domain_label}
                </span>
              ))}
            </div>
          </section>
        ) : null}

        {result.totalMax > 0 ? (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-extrabold text-slate-900">
                5ドメイン レーダーチャート
              </h2>
              <div className="mt-2">
                <RadarChart stats={domainList} />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-extrabold text-slate-900">
                ドメイン別スコア＆推奨アクション
              </h2>
              <div className="mt-4 space-y-3">
                {domainList.map((st) => (
                  <div key={st.id}>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">{st.label}</span>
                      <span className="text-slate-700">
                        {st.pct !== null
                          ? `${st.pct}% (${st.earned}/${st.max})`
                          : "未出題"}
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          st.pct === null
                            ? "bg-slate-200"
                            : st.pct >= 73
                              ? "bg-emerald-500"
                              : st.pct >= 55
                                ? "bg-sky-500"
                                : "bg-rose-500"
                        }`}
                        style={{ width: `${st.pct ?? 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-6 text-emerald-950">
                <p className="font-extrabold">推奨育成アクション</p>
                <p className="mt-1">{result.advice}</p>
              </div>
            </div>
          </section>
        ) : null}

        {result.hasApt ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">
              3ロール行動適性プロファイル
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {ROLES.map((r) => {
                const sc = result.aptScores[r];
                const mx = result.aptMax[r] || 50;
                const p = Math.round((sc / mx) * 100);
                return (
                  <div
                    key={r}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <p className="text-xs font-extrabold text-slate-900">{r}</p>
                    <p className="mt-1 text-2xl font-extrabold text-sky-700">
                      {sc} / {mx}
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-sky-600"
                        style={{ width: `${p}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {result.reviewItems.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              全問レビュー＆深掘り解説（{result.reviewItems.length}問）
            </h2>
            {result.reviewItems.map((rev) => (
              <div
                key={rev.item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                      {rev.item.id}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {rev.item.domain_label}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        rev.earned === 4
                          ? "bg-emerald-100 text-emerald-800"
                          : rev.earned === 0
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {rev.earned} / 4点
                    </span>
                  </div>
                </div>
                {rev.item.type === "sjt" ? (
                  <p className="mt-2 text-xs text-slate-600">
                    【状況】{rev.item.scenario}
                  </p>
                ) : null}
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {rev.item.question}
                </p>
                <DeepExplanationPanel
                  item={rev.item}
                  chosen={rev.choice}
                  collapsible
                  defaultOpen={rev.earned < 4}
                />
              </div>
            ))}
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              実戦アセスメント（7モード対応）
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              実戦アセスメント＆シナリオ診断
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              受験ごとに全250項目プールからランダム出題。結果画面から21列CSV・JSONのダウンロードと0点NG悪習慣アラートが確認できます。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            履歴を見る（{history.length}件）
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={profile.name}
            onChange={(e) => updateProfile({ name: e.target.value })}
            placeholder="氏名（任意・CSV出力用）"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <input
            type="text"
            value={profile.dept}
            onChange={(e) => updateProfile({ dept: e.target.value })}
            placeholder="所属部署（任意）"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <select
            value={profile.role}
            onChange={(e) => updateProfile({ role: e.target.value })}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                対象ロール：{r}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={profile.refScore}
            onChange={(e) => updateProfile({ refScore: e.target.value })}
            placeholder="版A参考スコア%（比較時任意）"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-700">
          <span className="font-bold text-slate-900">解説表示タイミング：</span>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="radio"
              name="fbMode"
              checked={feedbackMode === "instant"}
              onChange={() => setFeedbackMode("instant")}
            />
            1問ごとに即時解説
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="radio"
              name="fbMode"
              checked={feedbackMode === "end"}
              onChange={() => setFeedbackMode("end")}
            />
            全問終了後にまとめて解説（本番模試向け）
          </label>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          {
            mode: "combo" as const,
            title: "総合実戦アセスメント（標準）",
            meta: "35問 · 約25分",
            desc: "SJT15＋定量5＋適性15をバランスよく出題。初回診断・比較検証に最適。",
            tone: "border-emerald-300 bg-emerald-50/40",
          },
          {
            mode: "full" as const,
            title: "フル実戦模試（240点満点）",
            meta: "60問 · 約60分",
            desc: "各ドメインSJT8＋定量4をランダム抽出。半期・年次のランク認定向け。",
            tone: "border-slate-300 bg-white",
          },
          {
            mode: "hard" as const,
            title: "高難度 Lead / Principal 挑戦",
            meta: "30問 · 約35分",
            desc: "Lead/Principal水準限定のSJT22＋定量8。昇格候補のストレステスト。",
            tone: "border-slate-900 bg-slate-950 text-white",
          },
          {
            mode: "quant" as const,
            title: "定量・データ読解（10問ランダム）",
            meta: "10問 · 約15分",
            desc: "ROIC・回収期間・TCO・EVM・API試算など数値判断力を短時間強化。",
            tone: "border-amber-200 bg-amber-50/40",
          },
          {
            mode: "quant_all" as const,
            title: "定量・データ読解（全60問フル）",
            meta: "60問 · 約75分",
            desc: "定量プール全60問を一気に走破。計算ミスの癖を徹底解消。",
            tone: "border-amber-200 bg-white",
          },
          {
            mode: "apt" as const,
            title: "3ロール行動適性診断",
            meta: "30問 · 約5分",
            desc: "ST・BA・ITC各10問（各50点満点）で自然な行動志向を測定。",
            tone: "border-sky-200 bg-sky-50/40",
          },
        ].map((card) => {
          const isDark = card.mode === "hard";
          return (
            <button
              key={card.mode}
              type="button"
              onClick={() => startMode(card.mode)}
              className={`rounded-2xl border p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${card.tone}`}
            >
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isDark
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-900 text-white"
                }`}
              >
                {card.meta}
              </span>
              <h2
                className={`mt-3 text-base font-extrabold ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                {card.title}
              </h2>
              <p
                className={`mt-1.5 text-xs leading-6 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {card.desc}
              </p>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => startMode("weak")}
          className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md md:col-span-2 lg:col-span-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                弱点プール {weakIds.length}問
              </span>
              <h2 className="mt-2 text-base font-extrabold text-rose-950">
                弱点克服モード（過去の0点NG／満点未満のみ再出題）
              </h2>
              <p className="mt-1 text-xs text-rose-800">
                満点（4点）を取った問題は自動的にプールから卒業します。全問学習モードとも自動連携しています。
              </p>
            </div>
            <span className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white">
              再挑戦する →
            </span>
          </div>
        </button>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              5ドメイン個別集中演習
            </h2>
            <p className="text-xs text-slate-500">
              レーダーチャートで弱点だった領域だけを重点演習できます。
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={domFull}
              onChange={(e) => setDomFull(e.target.checked)}
            />
            全44問フルモード（OFF時は10問ランダム）
          </label>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {bank.meta.domains.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onClick={() => startMode(d.id)}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-emerald-400 hover:bg-emerald-50/50"
            >
              <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                Domain {String.fromCharCode(65 + i)}
              </span>
              <p className="mt-2 text-xs font-extrabold text-slate-900">
                {d.label}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                {domFull ? "全44問フル" : "10問集中"} →
              </p>
            </button>
          ))}
        </div>
      </section>

      {historyOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="診断履歴"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                診断履歴（最新50件）
              </h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="閉じる"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {history.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                まだ診断履歴はありません。
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-collapse text-left text-xs">
                  <thead className="bg-slate-900 text-white">
                    <tr>
                      <th className="px-3 py-2">日時</th>
                      <th className="px-3 py-2">氏名</th>
                      <th className="px-3 py-2">モード</th>
                      <th className="px-3 py-2">スコア</th>
                      <th className="px-3 py-2">獲得/満点</th>
                      <th className="px-3 py-2">ランク</th>
                      <th className="px-3 py-2">0点NG</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {history.map((h, i) => (
                      <tr key={i} className={i % 2 === 1 ? "bg-slate-50" : ""}>
                        <td className="px-3 py-2 whitespace-nowrap">{h.date}</td>
                        <td className="px-3 py-2">{h.name}</td>
                        <td className="px-3 py-2">{h.modeLabel}</td>
                        <td className="px-3 py-2 font-bold">
                          {h.pct !== null ? `${h.pct}%` : "-"}
                        </td>
                        <td className="px-3 py-2">
                          {h.max > 0 ? `${h.earned}/${h.max}` : "-"}
                        </td>
                        <td className="px-3 py-2">{h.rank}</td>
                        <td className="px-3 py-2">
                          {h.ngCount !== null ? `${h.ngCount}件` : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "診断履歴と弱点プールを消去しますか？（全問学習モードの進捗は保持されます）",
                    )
                  ) {
                    clearAssessmentHistory();
                    setHistory([]);
                    setWeakIds([]);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                履歴と弱点プールを消去
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
