import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { DiagramGallery } from "@/components/DiagramGallery";
import { DIAGRAMS, getCurriculumDocs } from "@/lib/content-loader";

const CATEGORY_META = {
  foundation: {
    label: "全体設計・比較ガイド",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  textbook: {
    label: "ロール別 実践教本",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  operations: {
    label: "運用・評価ガイド",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
} as const;

export default function CurriculumPage() {
  const docs = getCurriculumDocs();

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          カリキュラム・実践教本アーカイブ
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          実践教本・全体設計・図表ライブラリ
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          ゼロベース設計書からITストラテジスト／ビジネスアナリスト／社内ITコンサルタントの3実践教本、比較検証ガイド、アセスメント運用ガイドまで全6冊と高解像度図表2枚を収録しています。
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">
          高解像度ビジュアル図表（クリックで拡大）
        </h2>
        <DiagramGallery diagrams={DIAGRAMS} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">
          ドキュメント一覧（全{docs.length}冊）
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => {
            const cat = CATEGORY_META[doc.category];
            return (
              <Link
                key={doc.slug}
                href={`/curriculum/${doc.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cat.badgeClass}`}
                    >
                      {cat.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      約{doc.readMinutes}分
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-xs font-bold text-slate-400">
                    DOC-{doc.code}
                    {doc.role ? ` · ${doc.role}` : ""}
                  </p>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900 group-hover:text-emerald-700">
                    {doc.title}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-slate-600">
                    {doc.summary}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-bold text-emerald-700">
                  本文を読む
                  <ArrowRight
                    className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
