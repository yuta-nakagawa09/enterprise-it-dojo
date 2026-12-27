import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, GraduationCap } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { getCurriculumDocBySlug, getCurriculumDocs } from "@/lib/content-loader";
import { extractToc, parseMarkdown } from "@/lib/markdown-parser";

export function generateStaticParams() {
  return getCurriculumDocs().map((doc) => ({ slug: doc.slug }));
}

export default async function CurriculumDocPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getCurriculumDocBySlug(slug);
  if (!doc) notFound();

  const docs = getCurriculumDocs();
  const idx = docs.findIndex((d) => d.slug === slug);
  const prevDoc = idx > 0 ? docs[idx - 1] : null;
  const nextDoc = idx >= 0 && idx < docs.length - 1 ? docs[idx + 1] : null;

  const blocks = parseMarkdown(doc.body);
  const toc = extractToc(blocks);
  const primaryDomain = doc.domainIds[0] ?? "dom_a";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/curriculum"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          教材ライブラリへ戻る
        </Link>
        <Link
          href={`/study?domain=${primaryDomain}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <GraduationCap className="h-4 w-4" aria-hidden="true" />
          関連ドメインの問題を解く
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-extrabold text-slate-900">目次</p>
            <nav className="mt-3 space-y-1.5">
              {toc.map((heading) => (
                <a
                  key={heading.id}
                  href={`#${heading.id}`}
                  className="block rounded-lg px-2 py-1 text-xs leading-5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  {heading.text}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <header className="mb-6 border-b border-slate-200 pb-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono font-bold text-white">
                DOC-{doc.code}
              </span>
              {doc.role ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                  {doc.role}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                読了目安 約{doc.readMinutes}分
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {doc.title}
            </h1>
            <p className="mt-2 text-sm text-slate-600">{doc.summary}</p>
          </header>

          <MarkdownRenderer content={doc.body} />

          <nav className="mt-10 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
            {prevDoc ? (
              <Link
                href={`/curriculum/${prevDoc.slug}`}
                className="flex flex-col rounded-xl border border-slate-200 p-4 hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  前の教材
                </span>
                <span className="mt-1 text-sm font-bold text-slate-900">
                  {prevDoc.shortTitle}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {nextDoc ? (
              <Link
                href={`/curriculum/${nextDoc.slug}`}
                className="flex flex-col items-end rounded-xl border border-slate-200 p-4 text-right hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  次の教材
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="mt-1 text-sm font-bold text-slate-900">
                  {nextDoc.shortTitle}
                </span>
              </Link>
            ) : null}
          </nav>
        </article>
      </div>
    </div>
  );
}
