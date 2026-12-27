import { z } from "zod";

export const DomainIdSchema = z.enum([
  "dom_a",
  "dom_b",
  "dom_c",
  "dom_d",
  "dom_e",
]);
export type DomainId = z.infer<typeof DomainIdSchema>;

export const DifficultySchema = z.enum(["Practitioner", "Lead", "Principal"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const RoleSchema = z.enum([
  "ITストラテジスト",
  "ビジネスアナリスト",
  "社内ITコンサルタント",
]);
export type Role = z.infer<typeof RoleSchema>;

export const CaseRoleSchema = z.enum([
  "ITストラテジスト",
  "ビジネスアナリスト",
  "社内ITコンサルタント",
  "3ロール合同",
]);
export type CaseRole = z.infer<typeof CaseRoleSchema>;

export const DomainMetaSchema = z.object({
  id: DomainIdSchema,
  label: z.string().min(1),
  primary_role: z.string().min(1),
});
export type DomainMeta = z.infer<typeof DomainMetaSchema>;

export const RankMetaSchema = z.object({
  code: z.enum(["Junior", "Practitioner", "Lead", "Principal"]),
  label: z.string().min(1),
  min: z.number().int().min(0).max(100),
  max: z.number().int().min(0).max(100),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  desc: z.string().min(1),
});
export type RankMeta = z.infer<typeof RankMetaSchema>;

export const QuestionBankMetaSchema = z.object({
  title: z.string().min(1),
  version: z.string().min(1),
  date: z.string().min(1),
  study_mode_supported: z.boolean(),
  deep_guide_coverage: z.string().min(1),
  sjt_count: z.number().int().positive(),
  quant_count: z.number().int().positive(),
  aptitude_count: z.number().int().positive(),
  total_items: z.number().int().positive(),
  domains: z.array(DomainMetaSchema).length(5),
  ranks: z.array(RankMetaSchema).length(4),
});
export type QuestionBankMeta = z.infer<typeof QuestionBankMetaSchema>;

export const SjtOptionSchema = z.object({
  text: z.string().min(1),
  score: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(4)]),
  level_tag: z.string().min(1),
  feedback: z.string().min(1),
});
export type SjtOption = z.infer<typeof SjtOptionSchema>;

export const SjtDeepGuideSchema = z.object({
  why_best: z.string().min(1),
  pitfall_contrast: z.string().optional(),
  action_checklist: z.array(z.string().min(1)).default([]),
  meeting_phrase: z.string().optional(),
  related_ref: z.string().optional(),
});
export type SjtDeepGuide = z.infer<typeof SjtDeepGuideSchema>;

export const SjtQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.literal("sjt"),
  domain: DomainIdSchema,
  domain_label: z.string().min(1),
  role_focus: z.string().min(1),
  difficulty: DifficultySchema,
  scenario: z.string().min(1),
  question: z.string().min(1),
  options: z.array(SjtOptionSchema).length(4),
  key_takeaway: z.string().min(1),
  deep_guide: SjtDeepGuideSchema,
});
export type SjtQuestion = z.infer<typeof SjtQuestionSchema>;

export const QuantDeepGuideSchema = z.object({
  business_meaning: z.string().min(1),
  common_mistake: z.string().min(1),
  action_checklist: z.array(z.string().min(1)).default([]),
  related_ref: z.string().optional(),
});
export type QuantDeepGuide = z.infer<typeof QuantDeepGuideSchema>;

export const QuantQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.literal("quant"),
  domain: DomainIdSchema,
  domain_label: z.string().min(1),
  role_focus: z.string().min(1),
  difficulty: DifficultySchema,
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer_index: z.number().int().min(0).max(3),
  calculation_steps: z.string().min(1),
  key_takeaway: z.string().min(1),
  deep_guide: QuantDeepGuideSchema,
});
export type QuantQuestion = z.infer<typeof QuantQuestionSchema>;

export const AptitudeQuestionSchema = z.object({
  id: z.string().min(1),
  role: RoleSchema,
  text: z.string().min(1),
});
export type AptitudeQuestion = z.infer<typeof AptitudeQuestionSchema>;

export const QuestionBankSchema = z
  .object({
    meta: QuestionBankMetaSchema,
    sjt: z.array(SjtQuestionSchema),
    quant: z.array(QuantQuestionSchema),
    aptitude: z.array(AptitudeQuestionSchema),
  })
  .superRefine((bank, ctx) => {
    if (bank.sjt.length !== bank.meta.sjt_count) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `sjt count mismatch: expected ${bank.meta.sjt_count}, got ${bank.sjt.length}`,
      });
    }
    if (bank.quant.length !== bank.meta.quant_count) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `quant count mismatch: expected ${bank.meta.quant_count}, got ${bank.quant.length}`,
      });
    }
    if (bank.aptitude.length !== bank.meta.aptitude_count) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `aptitude count mismatch: expected ${bank.meta.aptitude_count}, got ${bank.aptitude.length}`,
      });
    }
    const total = bank.sjt.length + bank.quant.length + bank.aptitude.length;
    if (total !== bank.meta.total_items) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `total_items mismatch: expected ${bank.meta.total_items}, got ${total}`,
      });
    }

    const seen = new Set<string>();
    for (const item of [...bank.sjt, ...bank.quant, ...bank.aptitude]) {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate question id: ${item.id}`,
        });
      }
      seen.add(item.id);
    }

    for (const q of bank.sjt) {
      const scores = q.options.map((o) => o.score).sort((a, b) => a - b);
      if (scores.join(",") !== "0,1,2,4") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `SJT ${q.id} options must contain exact scores [0,1,2,4], got [${scores.join(",")}]`,
        });
      }
    }
  });
export type QuestionBank = z.infer<typeof QuestionBankSchema>;

export const CurriculumCategorySchema = z.enum([
  "foundation",
  "textbook",
  "operations",
]);
export type CurriculumCategory = z.infer<typeof CurriculumCategorySchema>;

export const CurriculumDocSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  code: z.string().regex(/^\d{2}$/),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  category: CurriculumCategorySchema,
  role: RoleSchema.nullable(),
  domainIds: z.array(DomainIdSchema).min(1),
  summary: z.string().min(1),
  readMinutes: z.number().int().positive(),
  body: z.string().min(1),
});
export type CurriculumDoc = z.infer<typeof CurriculumDocSchema>;

export const CurriculumCollectionSchema = z
  .array(CurriculumDocSchema)
  .min(1)
  .superRefine((docs, ctx) => {
    const slugs = new Set<string>();
    for (const d of docs) {
      if (slugs.has(d.slug)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate curriculum slug: ${d.slug}`,
        });
      }
      slugs.add(d.slug);
    }
  });

export const RubricCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  maxScore: z.number().int().positive(),
});
export type RubricCriterion = z.infer<typeof RubricCriterionSchema>;

export const SimulationCaseSchema = z.object({
  id: z.string().regex(/^case-[a-l]$/),
  code: z.string().regex(/^Case [A-L]$/),
  role: CaseRoleSchema,
  title: z.string().min(1),
  difficulty: DifficultySchema,
  domains: z.array(DomainIdSchema).min(1),
  situationMarkdown: z.string().min(1),
  questions: z.array(z.string().min(1)).min(1),
  modelAnswerPoints: z.array(z.string().min(1)).min(1),
});
export type SimulationCase = z.infer<typeof SimulationCaseSchema>;

export const SimulationCaseCollectionSchema = z
  .object({
    title: z.string().min(1),
    rubric: z.array(RubricCriterionSchema).length(4),
    cases: z.array(SimulationCaseSchema).length(12),
  })
  .superRefine((data, ctx) => {
    const ids = new Set<string>();
    for (const c of data.cases) {
      if (ids.has(c.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate case id: ${c.id}`,
        });
      }
      ids.add(c.id);
    }
  });
export type SimulationCaseCollection = z.infer<
  typeof SimulationCaseCollectionSchema
>;

export const QuestionsQuerySchema = z.object({
  type: z.enum(["all", "sjt", "quant", "apt"]).optional(),
  domain: DomainIdSchema.optional(),
  difficulty: DifficultySchema.optional(),
  q: z.string().max(200).optional(),
});

export const CasesQuerySchema = z.object({
  role: CaseRoleSchema.optional(),
  domain: DomainIdSchema.optional(),
});
