import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  Lightbulb,
  MessageSquareQuote,
  Wrench,
} from "lucide-react";
import type { QuizItem } from "@/lib/quiz-engine";

const KEYS = ["A", "B", "C", "D"] as const;

function scoreBadgeStyle(score: number): string {
  if (score === 4) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (score === 2) return "bg-sky-100 text-sky-800 border-sky-200";
  if (score === 1) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-rose-100 text-rose-800 border-rose-200";
}

function headerStyle(score: number): string {
  if (score === 4) return "bg-emerald-50 border-emerald-200";
  if (score === 2) return "bg-sky-50 border-sky-200";
  if (score === 1) return "bg-amber-50 border-amber-200";
  return "bg-rose-50 border-rose-200";
}

export function DeepExplanationPanel({
  item,
  chosen,
  collapsible = false,
  defaultOpen = true,
}: {
  item: QuizItem;
  chosen: number | undefined;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  if (item.type === "apt") {
    return (
      <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-slate-700">
        <p className="font-bold text-sky-900">
          行動志向インサイト：{item.role}
        </p>
        <p className="mt-1 text-xs leading-6 text-slate-600">
          この設問は正解・不正解ではなく、本人が自然にエネルギーを注ぎやすい行動パターンが「{item.role}」にどの程度フィットするかを5段階リッカート尺度で測定しています。
        </p>
      </div>
    );
  }

  if (item.type === "sjt") {
    const selectedOpt =
      chosen !== undefined ? item.options[chosen] : undefined;
    const earned = selectedOpt?.score ?? 0;
    const sortedOpts = item.options
      .map((opt, origIdx) => ({ ...opt, origIdx }))
      .sort((a, b) => b.score - a.score);
    const dg = item.deep_guide;

    const body = (
      <div className="space-y-4 p-4">
        <section className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
          <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
            <Lightbulb className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            最適解（4点）の根拠と構造解説
          </h4>
          <p className="mt-1.5 text-xs leading-6 text-slate-700 sm:text-sm">
            {dg.why_best}
          </p>
          <p className="mt-2 rounded-md bg-white/80 px-3 py-1.5 text-xs font-bold text-emerald-800">
            核心テイクアウェイ：{item.key_takeaway}
          </p>
        </section>

        <section>
          <h4 className="mb-2 text-xs font-extrabold text-slate-800">
            全4選択肢の配点・徹底比較（4点 ／ 2点 ／ 1点 ／ 0点）
          </h4>
          <div className="space-y-2">
            {sortedOpts.map((opt) => {
              const isYours = chosen !== undefined && opt.origIdx === chosen;
              return (
                <div
                  key={opt.origIdx}
                  className={`rounded-lg border p-3 text-xs ${
                    isYours
                      ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900/15"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${scoreBadgeStyle(opt.score)}`}
                    >
                      {opt.score}点 {opt.level_tag}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      選択肢 {KEYS[opt.origIdx] ?? opt.origIdx + 1}
                    </span>
                    {isYours ? (
                      <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                        あなたの選択
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 font-semibold text-slate-900">
                    {opt.text}
                  </p>
                  <p className="mt-1 text-slate-600">→ {opt.feedback}</p>
                </div>
              );
            })}
          </div>
          {dg.pitfall_contrast ? (
            <div className="mt-3 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-3 text-xs whitespace-pre-wrap text-amber-950">
              {dg.pitfall_contrast}
            </div>
          ) : null}
        </section>

        <section className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
          <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <Wrench className="h-4 w-4 text-slate-600" aria-hidden="true" />
            明日の現場で使える実践ポイント＆会議の一言
          </h4>
          {dg.action_checklist.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
              {dg.action_checklist.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          ) : null}
          {dg.meeting_phrase ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
              <MessageSquareQuote
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <span className="font-bold text-emerald-400">
                  会議・稟議で使える一言：
                </span>
                {dg.meeting_phrase}
              </div>
            </div>
          ) : null}
          {dg.related_ref ? (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              <BookOpen className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              関連教材：{dg.related_ref}
            </div>
          ) : null}
        </section>
      </div>
    );

    const header = (
      <div className={`border-b px-4 py-3 ${headerStyle(earned)}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${scoreBadgeStyle(earned)}`}
          >
            {selectedOpt ? `${selectedOpt.score} / 4点` : "未回答（0点）"}
          </span>
          <span className="text-xs font-bold text-slate-900 sm:text-sm">
            {selectedOpt && chosen !== undefined
              ? `あなたの選択：${KEYS[chosen] ?? ""}（${selectedOpt.level_tag}）`
              : "未回答のため0点扱い"}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-700 sm:text-sm">
          {selectedOpt
            ? selectedOpt.feedback
            : "まずは自分で判断を選んでみましょう。最適解との差を比較できます。"}
        </p>
      </div>
    );

    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {header}
        {collapsible ? (
          <details open={defaultOpen}>
            <summary className="cursor-pointer select-none border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
              全4選択肢の比較解説・実践アクションを表示 / 折りたたむ
            </summary>
            {body}
          </details>
        ) : (
          body
        )}
      </div>
    );
  }

  // Quant question
  const isCorrect = chosen !== undefined && chosen === item.answer_index;
  const correctKey = KEYS[item.answer_index] ?? "";
  const correctText = item.options[item.answer_index] ?? "";
  const dg = item.deep_guide;

  const body = (
    <div className="space-y-4 p-4">
      <section className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
          <Calculator className="h-4 w-4 text-amber-600" aria-hidden="true" />
          計算式・検算ステップ
        </h4>
        <pre className="mt-2 font-sans text-xs leading-6 whitespace-pre-wrap text-slate-800 sm:text-sm">
          {item.calculation_steps}
        </pre>
        <p className="mt-2 rounded-md bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
          要点：{item.key_takeaway}
        </p>
      </section>

      <section className="rounded-lg border border-sky-200 bg-sky-50/60 p-3.5">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
          <CheckCircle2 className="h-4 w-4 text-sky-600" aria-hidden="true" />
          経営・実務での読み解き方（CFO・役員への伝え方）
        </h4>
        <p className="mt-1.5 text-xs leading-6 text-slate-700 sm:text-sm">
          {dg.business_meaning}
        </p>
      </section>

      <section className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
          よくある計算ミス・ひっかけポイント
        </h4>
        <p className="mt-1.5 text-xs leading-6 text-amber-950 sm:text-sm">
          {dg.common_mistake}
        </p>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-3.5">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
          <Wrench className="h-4 w-4 text-slate-600" aria-hidden="true" />
          実務チェックポイント＆関連教材
        </h4>
        {dg.action_checklist.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
            {dg.action_checklist.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        ) : null}
        {dg.related_ref ? (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
            <BookOpen className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            関連教材：{dg.related_ref}
          </div>
        ) : null}
      </section>
    </div>
  );

  const header = (
    <div
      className={`border-b px-4 py-3 ${
        isCorrect
          ? "border-emerald-200 bg-emerald-50"
          : "border-rose-200 bg-rose-50"
      }`}
    >
      <p
        className={`text-xs font-extrabold sm:text-sm ${
          isCorrect ? "text-emerald-900" : "text-rose-900"
        }`}
      >
        {isCorrect
          ? `正解（4点）｜ ${correctKey}：${correctText}`
          : `不正解（0点）｜ 正解：${correctKey}：${correctText}`}
      </p>
      {chosen !== undefined && !isCorrect ? (
        <p className="mt-0.5 text-xs text-rose-800">
          あなたの回答：{KEYS[chosen] ?? ""}：{item.options[chosen] ?? ""}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {header}
      {collapsible ? (
        <details open={defaultOpen}>
          <summary className="cursor-pointer select-none border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
            計算ステップ・実務での読み解き方・落とし穴を表示 / 折りたたむ
          </summary>
          {body}
        </details>
      ) : (
        body
      )}
    </div>
  );
}
