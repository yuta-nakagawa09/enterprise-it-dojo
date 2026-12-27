import { describe, expect, it } from "vitest";
import { getQuestionBank } from "@/lib/content-loader";
import {
  buildAssessmentSession,
  computeStudySummary,
  CSV_HEADERS,
  filterStudyQuestions,
  generateResultCsv,
  getCareerRank,
  scoreAssessment,
  type StudyRecordsMap,
} from "@/lib/quiz-engine";

function seededRng(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("quiz engine", () => {
  const bank = getQuestionBank();

  it("builds exact item counts for all assessment modes", () => {
    const rng = seededRng(1);
    expect(buildAssessmentSession(bank, "combo", { rng })).toHaveLength(35);
    expect(buildAssessmentSession(bank, "full", { rng })).toHaveLength(60);
    expect(buildAssessmentSession(bank, "hard", { rng })).toHaveLength(30);
    expect(buildAssessmentSession(bank, "quant", { rng })).toHaveLength(10);
    expect(buildAssessmentSession(bank, "quant_all", { rng })).toHaveLength(60);
    expect(buildAssessmentSession(bank, "apt", { rng })).toHaveLength(30);
    expect(buildAssessmentSession(bank, "dom_a", { rng })).toHaveLength(10);
    expect(
      buildAssessmentSession(bank, "dom_a", { domFull: true, rng }),
    ).toHaveLength(44);
    expect(buildAssessmentSession(bank, "weak", { weakIds: [] })).toHaveLength(
      0,
    );
    expect(
      buildAssessmentSession(bank, "weak", {
        weakIds: [bank.sjt[0]!.id, bank.quant[0]!.id],
        rng,
      }),
    ).toHaveLength(2);
  });

  it("classifies career ranks and flags Lead/Principal with >=3 0pt NG answers", () => {
    expect(getCareerRank(54, bank.meta.ranks).code).toBe("Junior");
    expect(getCareerRank(55, bank.meta.ranks).code).toBe("Practitioner");
    expect(getCareerRank(73, bank.meta.ranks).code).toBe("Lead");
    expect(getCareerRank(88, bank.meta.ranks).code).toBe("Principal");

    // Pick 12 SJT items: 9 answered with 4pt, 3 answered with 0pt => 36/48 = 75% (Lead) + 3 NG
    const sample = bank.sjt.slice(0, 12);
    const answers: Record<string, number> = {};
    sample.forEach((item, idx) => {
      const targetScore = idx < 3 ? 0 : 4;
      const optIdx = item.options.findIndex((o) => o.score === targetScore);
      answers[item.id] = optIdx;
    });

    const result = scoreAssessment(
      sample,
      answers,
      bank.meta,
      { name: "山田 太郎", dept: "経営企画", role: "ITストラテジスト", refScore: "72" },
      "テスト",
      { now: new Date("2026-12-27T09:00:00Z") },
    );

    expect(result.pct).toBe(75);
    expect(result.ngCount).toBe(3);
    expect(result.rank).toBe("Lead（要レビュー）");

    const csv = generateResultCsv(result);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]!.split(",").length).toBe(CSV_HEADERS.length);
    expect(CSV_HEADERS).toHaveLength(21);
  });

  it("filters study items and summarizes progress accurately", () => {
    const firstSjt = bank.sjt[0]!;
    const secondSjt = bank.sjt[1]!;
    const records: StudyRecordsMap = {
      [firstSjt.id]: {
        lastScore: 4,
        bestScore: 4,
        attempts: 1,
        mastered: true,
        bookmarked: true,
        lastChoice: 0,
      },
      [secondSjt.id]: {
        lastScore: 0,
        bestScore: 0,
        attempts: 1,
        mastered: false,
        bookmarked: false,
        lastChoice: 1,
      },
    };

    const summary = computeStudySummary(bank, records);
    expect(summary.totalGraded).toBe(220);
    expect(summary.mastered).toBe(1);
    expect(summary.ng).toBe(1);
    expect(summary.bookmarked).toBe(1);
    expect(summary.unseen).toBe(218);

    const ngOnly = filterStudyQuestions(
      bank,
      {
        scope: "all_220",
        domain: "all",
        difficulty: "all",
        status: "ng",
        order: "seq",
      },
      records,
    );
    expect(ngOnly.map((q) => q.id)).toEqual([secondSjt.id]);

    const bmOnly = filterStudyQuestions(
      bank,
      {
        scope: "all_220",
        domain: "all",
        difficulty: "all",
        status: "bookmarked",
        order: "seq",
      },
      records,
    );
    expect(bmOnly.map((q) => q.id)).toEqual([firstSjt.id]);
  });
});
