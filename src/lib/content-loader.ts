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
