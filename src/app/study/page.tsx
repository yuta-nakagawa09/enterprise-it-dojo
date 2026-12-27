import { Suspense } from "react";
import { StudyApp } from "@/components/StudyApp";
import { getQuestionBank } from "@/lib/content-loader";

export default function StudyPage() {
  const bank = getQuestionBank();
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          全問学習スタジオを読み込み中...
        </div>
      }
    >
      <StudyApp bank={bank} />
    </Suspense>
  );
}
