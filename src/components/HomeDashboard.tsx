"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ClipboardCheck,
  GraduationCap,
  ShieldAlert,
  Star,
  Target,
} from "lucide-react";
import type { QuestionBank } from "@/lib/schemas";
import { computeStudySummary } from "@/lib/quiz-engine";
import {
  loadCaseWorkspace,
  loadHistory,
  loadStudyRecords,
  loadWeakIds,
  type HistoryEntry,
} from "@/lib/storage";

interface ProgressSnapshot {
  mastered: number;
  totalGraded: number;
  masteryPct: number;
  reviewCount: number;
  ngCount: number;
  bookmarked: number;
  weakCount: number;
  casesScored: number;
  latestRun: HistoryEntry | null;
}

export function HomeDashboard({ bank }: { bank: QuestionBank }) {
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const records = loadStudyRecords();
      const summary = computeStudySummary(bank, records);
      const weak = loadWeakIds();
      const hist = loadHistory();
      const caseMap = loadCaseWorkspace();
      const casesScored = Object.values(caseMap).filter(
        (entry) => Object.keys(entry.scores ?? {}).length > 0,
      ).length;

      setSnapshot({
        mastered: summary.mastered,
        totalGraded: summary.totalGraded,
        masteryPct: summary.masteryPct,
        reviewCount: summary.review + summary.ng,
        ngCount: summary.ng,
        bookmarked: summary.bookmarked,
        weakCount: weak.length,
        casesScored,
        latestRun: hist[0] ?? null,
      });
    });
  }, [bank]);

  const cards = [
    {
      href: "/curriculum",
      title: "実践教本",
      badge: "ST / BA / ITC 全3冊",
      desc: "ITストラテジスト・ビジネスアナリスト・社内ITコンサルタントの実践教本をWeb最適化表示。",
      icon: BookOpen,
      accent: "bg-sky-50 text-sky-700 border-sky-200",
    },
    {
      href: "/cases",
      title: "修羅場ケース演習",
      badge: "全12ケース × 20点",
      desc: "AI予算再設計・Excel解体・炎上・100日PMI・TSA・連邦型ガバナンス・KPI辞書・切替/CSIRT・データ主権を実践。",
      icon: BriefcaseBusiness,
      accent: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      href: "/study",
      title: "全問学習スタジオ",
      badge: "290項目（詳細解説260）",
      desc: "ドメイン・難易度・状態・キーワードで自在に絞り込み。進捗と★ブックマークは自動保存。",
      icon: GraduationCap,
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      href: "/assessment",
      title: "実戦アセスメント",
      badge: "4モード＋ドメイン別",
      desc: "総合診断・240点フル模試・適性診断・弱点克服・ドメイン別集中演習＋CSV/JSON出力。",
      icon: ClipboardCheck,
      accent: "bg-slate-100 text-slate-800 border-slate-300",
    },
  ] as const;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-slate-950 px-6 py-10 text-white shadow-sm sm:px-10 sm:py-12">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              完全決定論・APIキー不要 · 5ドメイン × 3ロール × 290項目
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              エンタープライズIT実戦道場
            </h1>
            <p className="text-sm leading-7 text-slate-300 sm:text-base">
              「知っている」から「修羅場で判断できる」へ。全12章の実践教本3冊・12のオリジナルケース演習・重み付けSJT190問＋定量読解70問＋適性30問を1つの学習＆テスト基盤に統合しました。
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/assessment"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                実戦アセスメントを開始
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/study"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                全290問を学習する
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-[330px] shrink-0">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-[11px] font-medium text-slate-400">問題バンク</p>
              <p className="mt-1 text-2xl font-extrabold text-white">290問</p>
              <p className="mt-0.5 text-[11px] text-emerald-400">
                SJT190 / 定量70 / 適性30
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-[11px] font-medium text-slate-400">深掘り解説</p>
              <p className="mt-1 text-2xl font-extrabold text-white">260/260</p>
              <p className="mt-0.5 text-[11px] text-emerald-400">100% 網羅</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-[11px] font-medium text-slate-400">実践教本</p>
              <p className="mt-1 text-2xl font-extrabold text-white">3冊</p>
              <p className="mt-0.5 text-[11px] text-sky-400">各12章 · 計36章</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-[11px] font-medium text-slate-400">修羅場ケース</p>
              <p className="mt-1 text-2xl font-extrabold text-white">12本</p>
              <p className="mt-0.5 text-[11px] text-amber-400">4観点ルーブリック</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ href, title, badge, desc, icon: Icon, accent }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${accent}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {badge}
                </span>
              </div>
              <h2 className="mt-4 text-base font-extrabold text-slate-900 group-hover:text-emerald-700">
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-6 text-slate-600">{desc}</p>
            </div>
            <div className="mt-4 flex items-center gap-1 text-xs font-bold text-emerald-700">
              開く
              <ArrowRight
                className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              あなたの学習・診断ステータス（ブラウザ自動保存）
            </h2>
            <p className="text-xs text-slate-500">
              アカウント登録不要。進捗・ブックマーク・弱点プール・ケース回答はこのブラウザに保存されます。
            </p>
          </div>
          {snapshot && snapshot.weakCount > 0 ? (
            <Link
              href="/assessment?mode=weak"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              弱点プール {snapshot.weakCount}問 を復習
            </Link>
          ) : null}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-500">全260問 習得率</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {snapshot ? `${snapshot.masteryPct}%` : "0%"}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {snapshot
                ? `${snapshot.mastered} / ${snapshot.totalGraded}問 習得済`
                : `0 / ${bank.sjt.length + bank.quant.length}問 習得済`}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${snapshot?.masteryPct ?? 0}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-500">要復習 / 0点NG</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-600">
              {snapshot ? `${snapshot.reviewCount}問` : "0問"}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {snapshot ? `うち0点NG: ${snapshot.ngCount}問` : "未受験"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              ブックマーク / ケース演習
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {snapshot ? `${snapshot.bookmarked}問` : "0問"}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {snapshot ? `採点済ケース: ${snapshot.casesScored} / 12本` : "採点済ケース: 0 / 12本"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-500">直近アセスメント</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {snapshot?.latestRun
                ? snapshot.latestRun.pct !== null
                  ? `${snapshot.latestRun.pct}%`
                  : "適性完了"
                : "未受験"}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {snapshot?.latestRun
                ? `${snapshot.latestRun.rank} · ${snapshot.latestRun.date.slice(0, 10)}`
                : "まずは総合診断(35問)がおすすめ"}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900">
            5ドメイン設計（各ドメイン SJT38問＋定量14問）
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            クリックすると該当ドメインの学習スタジオへ直接ジャンプします。
          </p>
          <div className="mt-4 space-y-2.5">
            {bank.meta.domains.map((domain, idx) => (
              <Link
                key={domain.id}
                href={`/study?domain=${domain.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm transition hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                      Domain {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="truncate font-bold text-slate-900">
                      {domain.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    重点ロール：{domain.primary_role}
                  </p>
                </div>
                <span className="ml-3 shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  52問
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900">
            4段階キャリアランク判定基準
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            総合スコアに加え、0点NG選択肢が3件以上の場合はLead/Principalでも「要レビュー」が付与されます。
          </p>
          <div className="mt-4 space-y-3">
            {bank.meta.ranks.map((rank) => (
              <div
                key={rank.code}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 rounded-full"
                      style={{ backgroundColor: rank.color }}
                      aria-hidden="true"
                    />
                    <span className="font-extrabold text-slate-900">
                      {rank.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      （{rank.label}）
                    </span>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                    {rank.min}〜{rank.max}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{rank.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
