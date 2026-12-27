import rawQuestionBank from "@/data/question-bank.json";
import rawCurriculumDocs from "@/data/curriculum-docs.json";
import rawSimulationCases from "@/data/simulation-cases.json";
import {
  CurriculumCollectionSchema,
  QuestionBankSchema,
  SimulationCaseCollectionSchema,
  type CurriculumDoc,
  type QuestionBank,
  type SimulationCaseCollection,
} from "./schemas";

export interface DiagramAsset {
  readonly id: string;
  readonly src: string;
  readonly title: string;
  readonly caption: string;
  readonly width: number;
  readonly height: number;
}

export const DIAGRAMS: readonly DiagramAsset[] = [
  {
    id: "domain-role-matrix",
    src: "/diagrams/domain-role-matrix.png",
    title: "5ドメイン×3ロール 実戦マトリクス",
    caption:
      "経営・財務・事業モデルから組織力学・変革定着までの5領域と、ST・BA・ITCの主戦場/協働マップ（1800×1100）。",
    width: 1800,
    height: 1100,
  },
  {
    id: "transformation-loop",
    src: "/diagrams/transformation-loop.png",
    title: "変革案件の意思決定・炎上予防・価値創出ループ",
    caption:
      "決算・課題起点から仮説検証、業務解体・技術選択、契約・危機管理、定着・ROIC回収までの5段階ループ（1800×1100）。",
    width: 1800,
    height: 1100,
  },
];

let cachedBank: QuestionBank | null = null;
let cachedDocs: CurriculumDoc[] | null = null;
let cachedCases: SimulationCaseCollection | null = null;

export function getQuestionBank(): QuestionBank {
  if (!cachedBank) {
    cachedBank = QuestionBankSchema.parse(rawQuestionBank);
  }
  return cachedBank;
}

export function getCurriculumDocs(): CurriculumDoc[] {
  if (!cachedDocs) {
    cachedDocs = CurriculumCollectionSchema.parse(rawCurriculumDocs);
  }
  return cachedDocs;
}

export function getCurriculumDocBySlug(slug: string): CurriculumDoc | null {
  return getCurriculumDocs().find((doc) => doc.slug === slug) ?? null;
}

export function getSimulationCases(): SimulationCaseCollection {
  if (!cachedCases) {
    cachedCases = SimulationCaseCollectionSchema.parse(rawSimulationCases);
  }
  return cachedCases;
}
