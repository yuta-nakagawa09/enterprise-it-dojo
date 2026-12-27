import fs from "node:fs";
import path from "node:path";
import rawQuestionBank from "../src/data/question-bank.json";
import rawCurriculumDocs from "../src/data/curriculum-docs.json";
import rawSimulationCases from "../src/data/simulation-cases.json";
import {
  CurriculumCollectionSchema,
  QuestionBankSchema,
  SimulationCaseCollectionSchema,
} from "../src/lib/schemas";

const errors: string[] = [];

const bankResult = QuestionBankSchema.safeParse(rawQuestionBank);
if (!bankResult.success) {
  errors.push(
    `question-bank.json validation failed: ${JSON.stringify(bankResult.error.issues)}`,
  );
}

const docsResult = CurriculumCollectionSchema.safeParse(rawCurriculumDocs);
if (!docsResult.success) {
  errors.push(
    `curriculum-docs.json validation failed: ${JSON.stringify(docsResult.error.issues)}`,
  );
}

const casesResult = SimulationCaseCollectionSchema.safeParse(rawSimulationCases);
if (!casesResult.success) {
  errors.push(
    `simulation-cases.json validation failed: ${JSON.stringify(casesResult.error.issues)}`,
  );
}

const requiredDiagrams = [
  "public/diagrams/domain-role-matrix.png",
  "public/diagrams/transformation-loop.png",
];
for (const relPath of requiredDiagrams) {
  if (!fs.existsSync(path.join(process.cwd(), relPath))) {
    errors.push(`Missing diagram asset: ${relPath}`);
  }
}

// Public metadata/brand guard: ensure legacy prefix does not leak into public titles/slugs/labels
const forbidden = /jtc/i;
if (bankResult.success) {
  if (forbidden.test(bankResult.data.meta.title)) {
    errors.push("question-bank meta.title contains forbidden prefix");
  }
  for (const d of bankResult.data.meta.domains) {
    if (forbidden.test(d.label)) {
      errors.push(`domain label ${d.id} contains forbidden prefix: ${d.label}`);
    }
  }
}
if (docsResult.success) {
  for (const doc of docsResult.data) {
    if (forbidden.test(doc.slug) || forbidden.test(doc.title) || forbidden.test(doc.shortTitle)) {
      errors.push(`curriculum doc ${doc.slug} metadata contains forbidden prefix`);
    }
  }
}
if (casesResult.success) {
  if (forbidden.test(casesResult.data.title)) {
    errors.push("simulation-cases title contains forbidden prefix");
  }
  for (const c of casesResult.data.cases) {
    if (forbidden.test(c.id) || forbidden.test(c.title)) {
      errors.push(`simulation case ${c.id} metadata contains forbidden prefix`);
    }
  }
}

if (errors.length > 0) {
  console.error(JSON.stringify({ status: "failed", errors }, null, 2));
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      status: "ok",
      questions: {
        sjt: bankResult.data?.sjt.length ?? 0,
        quant: bankResult.data?.quant.length ?? 0,
        aptitude: bankResult.data?.aptitude.length ?? 0,
        total: bankResult.data?.meta.total_items ?? 0,
        deepGuideCoverage: bankResult.data?.meta.deep_guide_coverage ?? "",
      },
      curriculumDocs: docsResult.data?.length ?? 0,
      simulationCases: casesResult.data?.cases.length ?? 0,
      diagramsVerified: requiredDiagrams.length,
    },
    null,
    2,
  ),
);
