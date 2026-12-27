import { describe, expect, it } from "vitest";
import {
  getCurriculumDocBySlug,
  getCurriculumDocs,
  getQuestionBank,
  getSimulationCases,
} from "@/lib/content-loader";

describe("content validation", () => {
  it("loads exactly 290 validated items with 100% deep_guide coverage on graded items", () => {
    const bank = getQuestionBank();
    expect(bank.sjt).toHaveLength(190);
    expect(bank.quant).toHaveLength(70);
    expect(bank.aptitude).toHaveLength(30);
    expect(bank.meta.deep_guide_coverage).toBe("260/260");
    expect(bank.meta.domains).toHaveLength(5);
    expect(bank.meta.ranks).toHaveLength(4);
    expect(bank.meta.title.toLowerCase()).not.toContain("jtc");
    for (const d of bank.meta.domains) {
      expect(d.label.toLowerCase()).not.toContain("jtc");
    }
  });

  it("loads the 3 enriched role textbook curriculum docs", () => {
    const docs = getCurriculumDocs();
    expect(docs).toHaveLength(3);
    expect(docs.map((d) => d.slug)).toEqual([
      "it-strategist",
      "business-analyst",
      "it-consultant",
    ]);
    expect(getCurriculumDocBySlug("zero-base-design")).toBeNull();
    for (const doc of docs) {
      expect(doc.title.toLowerCase()).not.toContain("jtc");
      expect(doc.slug.toLowerCase()).not.toContain("jtc");
      expect(doc.body.toLowerCase()).not.toContain("jtc");
      expect(doc.body).not.toContain("```");
      expect(doc.body.length).toBeGreaterThanOrEqual(12000);
      const chapters = doc.body
        .split("\n")
        .filter((line) => line.startsWith("## "));
      expect(chapters.length).toBeGreaterThanOrEqual(12);
    }
  });

  it("loads all 12 simulation cases with 4-criteria rubric", () => {
    const data = getSimulationCases();
    expect(data.cases).toHaveLength(12);
    expect(data.rubric).toHaveLength(4);
    expect(data.cases.map((c) => c.code)).toEqual([
      "Case A",
      "Case B",
      "Case C",
      "Case D",
      "Case E",
      "Case F",
      "Case G",
      "Case H",
      "Case I",
      "Case J",
      "Case K",
      "Case L",
    ]);
  });
});
