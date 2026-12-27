import { NextResponse } from "next/server";
import {
  DIAGRAMS,
  getCurriculumDocs,
  getQuestionBank,
  getSimulationCases,
} from "@/lib/content-loader";

export async function GET() {
  const bank = getQuestionBank();
  const docs = getCurriculumDocs();
  const casesData = getSimulationCases();

  return NextResponse.json({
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
      diagrams: DIAGRAMS.length,
    },
    domainsCount: bank.meta.domains.length,
  });
}
