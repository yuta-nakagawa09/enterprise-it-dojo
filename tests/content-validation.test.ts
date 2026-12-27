import { describe, expect, it } from "vitest";
import {
  DIAGRAMS,
  getCurriculumDocBySlug,
  getCurriculumDocs,
  getQuestionBank,
  getSimulationCases,
} from "@/lib/content-loader";

describe("content validation", () => {
  it("loads exactly 250 validated items with 100% deep_guide coverage on graded items", () => {
    const bank = getQuestionBank();
    expect(bank.sjt).toHaveLength(160);
    expect(bank.quant).toHaveLength(60);
    expect(bank.aptitude).toHaveLength(30);
    expect(bank.meta.deep_guide_coverage).toBe("220/220");
    expect(bank.meta.domains).toHaveLength(5);
    expect(bank.meta.ranks).toHaveLength(4);
    expect(bank.meta.title.toLowerCase()).not.toContain("jtc");
    for (const d of bank.meta.domains) {
      expect(d.label.toLowerCase()).not.toContain("jtc");
    }
  });

  it("loads all 6 curriculum docs and references both high-res diagrams", () => {
    const docs = getCurriculumDocs();
    expect(docs).toHaveLength(6);
    const design = getCurriculumDocBySlug("zero-base-design");
    expect(design).not.toBeNull();
    expect(design?.body).toContain("/diagrams/domain-role-matrix.png");
    expect(design?.body).toContain("/diagrams/transformation-loop.png");
    expect(DIAGRAMS).toHaveLength(2);
    for (const doc of docs) {
      expect(doc.title.toLowerCase()).not.toContain("jtc");
      expect(doc.slug.toLowerCase()).not.toContain("jtc");
    }
  });

  it("loads all 8 simulation cases with 4-criteria rubric", () => {
    const data = getSimulationCases();
    expect(data.cases).toHaveLength(8);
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
    ]);
  });
});
