import { Suspense } from "react";
import { AssessmentApp } from "@/components/AssessmentApp";
import { getQuestionBank } from "@/lib/content-loader";

export default function AssessmentPage() {
  const bank = getQuestionBank();
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          実戦アセスメントを読み込み中...
        </div>
      }
    >
      <AssessmentApp bank={bank} />
    </Suspense>
  );
}
