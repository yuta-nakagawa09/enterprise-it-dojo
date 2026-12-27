import Link from "next/link";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "エンタープライズIT実戦道場 | IT Talent Dojo",
  description:
    "実践教本3冊・12の修羅場ケース演習・290項目アセスメントを統合した学習＆テスト基盤。完全決定論・APIキー不要のSoftware Factory構成。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="flex min-h-screen flex-col antialiased">
        <SiteHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="space-y-0.5">
              <p className="font-semibold text-slate-700">
                エンタープライズIT実戦道場（IT Talent Dojo）
              </p>
              <p>
                完全決定論・APIキー不要 · GitHub + Vercel + pstack Software
                Factory 構成
              </p>
            </div>
            <nav className="flex flex-wrap gap-4">
              <Link href="/curriculum" className="hover:text-slate-900">
                実践教本
              </Link>
              <Link href="/cases" className="hover:text-slate-900">
                修羅場ケース12選
              </Link>
              <Link href="/study" className="hover:text-slate-900">
                全問学習290
              </Link>
              <Link href="/assessment" className="hover:text-slate-900">
                実戦アセスメント
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
