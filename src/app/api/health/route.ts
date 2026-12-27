import { NextRequest, NextResponse } from "next/server";
import {
  getCurriculumDocs,
  getQuestionBank,
  getSimulationCases,
} from "@/lib/content-loader";
import { enforceApiRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const limited = enforceApiRateLimit(req, "health");
  if (limited) return limited;

  const bank = getQuestionBank();
  const docs = getCurriculumDocs();
  const casesData = getSimulationCases();

  return NextResponse.json(
    {
      status: "ok",
      app: "enterprise-it-dojo",
      version: bank.meta.version,
      counts: {
        sjt: bank.sjt.length,
        quant: bank.quant.length,
        aptitude: bank.aptitude.length,
        totalQuestions:
          bank.sjt.length + bank.quant.length + bank.aptitude.length,
        curriculumDocs: docs.length,
        simulationCases: casesData.cases.length,
      },
      domainsCount: bank.meta.domains.length,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
