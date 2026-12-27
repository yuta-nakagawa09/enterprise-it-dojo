import type {
  AptitudeQuestion,
  Difficulty,
  DomainId,
  QuantQuestion,
  QuestionBank,
  QuestionBankMeta,
  RankMeta,
  Role,
  SjtQuestion,
} from "./schemas";

export interface AptitudeQuizItem extends AptitudeQuestion {
  type: "apt";
}

export type QuizItem = SjtQuestion | QuantQuestion | AptitudeQuizItem;

export type AssessmentMode =
  | "combo"
  | "full"
  | "hard"
  | "quant"
  | "quant_all"
  | "apt"
  | "weak"
  | DomainId;

export interface StudyRecord {
  lastScore: number | null;
  bestScore: number;
  attempts: number;
  mastered: boolean;
  bookmarked: boolean;
  lastChoice: number | null;
}

export type StudyRecordsMap = Record<string, StudyRecord>;

export type StudyScope = "all_220" | "all_250" | "sjt_160" | "quant_60";
export type StudyStatusFilter = "all" | "unseen" | "review" | "ng" | "bookmarked";
export type StudyOrder = "seq" | "rand";

export interface StudyFilters {
  scope: StudyScope;
  domain: "all" | DomainId;
  difficulty: "all" | Difficulty;
  status: StudyStatusFilter;
  order: StudyOrder;
  q?: string;
}

export interface StudySummary {
  totalGraded: number;
  mastered: number;
  review: number;
  ng: number;
  unseen: number;
  bookmarked: number;
  masteryPct: number;
}

export interface ExamineeProfile {
  name: string;
  dept: string;
  role: string;
  refScore: string;
}

export interface DomainStat {
  id: DomainId;
  label: string;
  earned: number;
  max: number;
  pct: number | null;
}

export interface ReviewItem {
  item: SjtQuestion | QuantQuestion;
  choice: number | undefined;
  earned: number;
  max: 4;
}

export interface AssessmentResult {
  date: string;
  dateOnly: string;
  name: string;
  dept: string;
  role: string;
  refScore: string;
  modeLabel: string;
  pct: number | null;
  totalEarned: number;
  totalMax: number;
  rank: string;
  rankCode: string;
  rankName: string;
  rankDesc: string;
  ngCount: number | null;
  domStats: Record<DomainId, DomainStat>;
  aptScores: Record<Role, number>;
  aptMax: Record<Role, number>;
  hasApt: boolean;
  topAptRole: string;
  weakDom: DomainStat | null;
  advice: string;
  reviewItems: ReviewItem[];
}

const ROLES: readonly Role[] = [
  "ITストラテジスト",
  "ビジネスアナリスト",
  "社内ITコンサルタント",
];

const ADVICE_MAP: Record<DomainId, string> = {
  dom_a:
    "「ST実践教本」（PL/BS/CF・ROIC・AI撤退基準）と Case A / Case E を重点学習してください。",
  dom_b:
    "「BA実践教本」（VSM・暗黙知・パレート80/20）と Case B / Case F を重点学習してください。",
  dom_c:
    "「ITC実践教本」第2章（レガシー刷新4方式・AI/ゼロトラスト）と Case H を精読してください。",
  dom_d:
    "「ITC実践教本」第3〜5章（見積解体・多段階契約・炎上48時間初動）と Case C / Case G を演習してください。",
  dom_e:
    "「シミュレーション演習」Case D（100日PMI）と運用ガイドで組織力学・RACI・定着を強化してください。",
};

export const MODE_LABELS: Record<AssessmentMode, string> = {
  combo: "総合実戦アセスメント（35問）",
  full: "フル実戦模試（60問・240点）",
  hard: "高難度 Lead/Principal 挑戦（30問）",
  quant: "定量・データ読解（10問ランダム）",
  quant_all: "定量・データ読解（全60問フル）",
  apt: "3ロール行動適性診断（30問）",
  weak: "弱点克服モード",
  dom_a: "Domain A 集中演習",
  dom_b: "Domain B 集中演習",
  dom_c: "Domain C 集中演習",
  dom_d: "Domain D 集中演習",
  dom_e: "Domain E 集中演習",
};

export function shuffleItems<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = result[i];
    const target = result[j];
    if (current !== undefined && target !== undefined) {
      result[i] = target;
      result[j] = current;
    }
  }
  return result;
}

export function getAssessmentModeLabel(
  bank: QuestionBank,
  mode: AssessmentMode,
  domFull = false,
): string {
  if (mode.startsWith("dom_")) {
    const domain = bank.meta.domains.find((d) => d.id === mode);
    const label = domain?.label ?? mode;
    return `${label}（${domFull ? "全44問フル" : "10問集中"}）`;
  }
  return MODE_LABELS[mode];
}

export function buildAssessmentSession(
  bank: QuestionBank,
  mode: AssessmentMode,
  options: { domFull?: boolean; weakIds?: readonly string[]; rng?: () => number } = {},
): QuizItem[] {
  const rng = options.rng ?? Math.random;

  if (mode === "combo") {
    const sjts: QuizItem[] = [];
    const quants: QuizItem[] = [];
    for (const d of bank.meta.domains) {
      sjts.push(
        ...shuffleItems(
          bank.sjt.filter((q) => q.domain === d.id),
          rng,
        ).slice(0, 3),
      );
      quants.push(
        ...shuffleItems(
          bank.quant.filter((q) => q.domain === d.id),
          rng,
        ).slice(0, 1),
      );
    }
    const apts: AptitudeQuizItem[] = [];
    for (const r of ROLES) {
      const picked = shuffleItems(
        bank.aptitude.filter((a) => a.role === r),
        rng,
      ).slice(0, 5);
      for (const a of picked) {
        apts.push({ ...a, type: "apt" });
      }
    }
    return [...shuffleItems(sjts, rng), ...shuffleItems(quants, rng), ...apts];
  }

  if (mode === "full") {
    const sjts: QuizItem[] = [];
    const quants: QuizItem[] = [];
    for (const d of bank.meta.domains) {
      sjts.push(
        ...shuffleItems(
          bank.sjt.filter((q) => q.domain === d.id),
          rng,
        ).slice(0, 8),
      );
      quants.push(
        ...shuffleItems(
          bank.quant.filter((q) => q.domain === d.id),
          rng,
        ).slice(0, 4),
      );
    }
    return [...shuffleItems(sjts, rng), ...shuffleItems(quants, rng)];
  }

  if (mode === "hard") {
    const hardSjt = shuffleItems(
      bank.sjt.filter(
        (q) => q.difficulty === "Lead" || q.difficulty === "Principal",
      ),
      rng,
    ).slice(0, 22);
    const hardQuant = shuffleItems(
      bank.quant.filter(
        (q) => q.difficulty === "Lead" || q.difficulty === "Principal",
      ),
      rng,
    ).slice(0, 8);
    return shuffleItems([...hardSjt, ...hardQuant], rng);
  }

  if (mode === "quant") {
    return shuffleItems(bank.quant, rng).slice(0, 10);
  }

  if (mode === "quant_all") {
    return shuffleItems(bank.quant, rng);
  }

  if (mode === "apt") {
    return bank.aptitude.map((a) => ({ ...a, type: "apt" as const }));
  }

  if (mode === "weak") {
    const weakSet = new Set(options.weakIds ?? []);
    if (weakSet.size === 0) return [];
    const pool: QuizItem[] = [...bank.sjt, ...bank.quant];
    return shuffleItems(
      pool.filter((q) => weakSet.has(q.id)),
      rng,
    );
  }

  // Domain mode (dom_a .. dom_e)
  const domSjt = shuffleItems(
    bank.sjt.filter((q) => q.domain === mode),
    rng,
  );
  const domQuant = shuffleItems(
    bank.quant.filter((q) => q.domain === mode),
    rng,
  );
  if (options.domFull) {
    return [...domSjt, ...domQuant];
  }
  return [...domSjt.slice(0, 8), ...domQuant.slice(0, 2)];
}

export function getStudyPoolByScope(
  bank: QuestionBank,
  scope: StudyScope,
): QuizItem[] {
  if (scope === "sjt_160") return [...bank.sjt];
  if (scope === "quant_60") return [...bank.quant];
  if (scope === "all_250") {
    return [
      ...bank.sjt,
      ...bank.quant,
      ...bank.aptitude.map((a) => ({ ...a, type: "apt" as const })),
    ];
  }
  return [...bank.sjt, ...bank.quant];
}

export function filterStudyQuestions(
  bank: QuestionBank,
  filters: StudyFilters,
  records: StudyRecordsMap,
  rng: () => number = Math.random,
): QuizItem[] {
  const query = (filters.q ?? "").trim().toLowerCase();
  const pool = getStudyPoolByScope(bank, filters.scope);

  const filtered = pool.filter((item) => {
    if (filters.domain !== "all") {
      if (item.type === "apt") return false;
      if (item.domain !== filters.domain) return false;
    }
    if (filters.difficulty !== "all") {
      if (item.type === "apt") return false;
      if (item.difficulty !== filters.difficulty) return false;
    }
    const rec = records[item.id];
    if (filters.status === "unseen" && rec && rec.attempts > 0) return false;
    if (filters.status === "review") {
      if (!rec || rec.attempts === 0 || item.type === "apt") return false;
      if (rec.mastered || rec.lastScore === 4) return false;
    }
    if (filters.status === "ng") {
      if (!rec || rec.attempts === 0 || item.type === "apt") return false;
      if (rec.lastScore !== 0) return false;
    }
    if (filters.status === "bookmarked" && (!rec || !rec.bookmarked)) {
      return false;
    }

    if (query.length > 0) {
      const haystack =
        item.type === "sjt"
          ? `${item.id} ${item.domain_label} ${item.role_focus} ${item.scenario} ${item.question} ${item.key_takeaway}`.toLowerCase()
          : item.type === "quant"
            ? `${item.id} ${item.domain_label} ${item.question} ${item.key_takeaway}`.toLowerCase()
            : `${item.id} ${item.role} ${item.text}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return filters.order === "rand" ? shuffleItems(filtered, rng) : filtered;
}

export function computeStudySummary(
  bank: QuestionBank,
  records: StudyRecordsMap,
): StudySummary {
  const graded = [...bank.sjt, ...bank.quant];
  let mastered = 0;
  let review = 0;
  let ng = 0;
  let unseen = 0;
  let bookmarked = 0;

  for (const q of graded) {
    const r = records[q.id];
    if (r?.bookmarked) bookmarked += 1;
    if (!r || r.attempts === 0) {
      unseen += 1;
      continue;
    }
    if (r.mastered || r.lastScore === 4) {
      mastered += 1;
    } else if (r.lastScore === 0) {
      ng += 1;
    } else {
      review += 1;
    }
  }
  for (const a of bank.aptitude) {
    if (records[a.id]?.bookmarked) bookmarked += 1;
  }

  const totalGraded = graded.length;
  const masteryPct =
    totalGraded > 0 ? Math.round((mastered / totalGraded) * 100) : 0;

  return {
    totalGraded,
    mastered,
    review,
    ng,
    unseen,
    bookmarked,
    masteryPct,
  };
}

export function getCareerRank(pct: number, ranks: readonly RankMeta[]): RankMeta {
  for (const rank of ranks) {
    if (pct >= rank.min && pct <= rank.max) {
      return rank;
    }
  }
  const fallback = ranks[0];
  if (!fallback) {
    throw new Error("Question bank meta.ranks must not be empty");
  }
  return fallback;
}

export function computeItemScore(item: QuizItem, choice: number | undefined): number {
  if (choice === undefined) return 0;
  if (item.type === "sjt") {
    return item.options[choice]?.score ?? 0;
  }
  if (item.type === "quant") {
    return choice === item.answer_index ? 4 : 0;
  }
  return choice;
}

export function scoreAssessment(
  items: readonly QuizItem[],
  answers: Readonly<Record<string, number>>,
  meta: QuestionBankMeta,
  profile: ExamineeProfile,
  modeLabel: string,
  options: { isStudy?: boolean; now?: Date } = {},
): AssessmentResult {
  const isStudy = options.isStudy ?? false;
  const now = options.now ?? new Date();

  const domStats: Record<DomainId, DomainStat> = {
    dom_a: { id: "dom_a", label: "経営・財務・事業モデル思考", earned: 0, max: 0, pct: null },
    dom_b: { id: "dom_b", label: "業務構造改革・現場データ設計", earned: 0, max: 0, pct: null },
    dom_c: { id: "dom_c", label: "技術・アーキテクチャ・AI実装判断", earned: 0, max: 0, pct: null },
    dom_d: { id: "dom_d", label: "案件統率・調達契約・ベンダー統制", earned: 0, max: 0, pct: null },
    dom_e: { id: "dom_e", label: "組織力学・合意形成・変革定着", earned: 0, max: 0, pct: null },
  };
  for (const d of meta.domains) {
    domStats[d.id] = { id: d.id, label: d.label, earned: 0, max: 0, pct: null };
  }

  const aptScores: Record<Role, number> = {
    ITストラテジスト: 0,
    ビジネスアナリスト: 0,
    社内ITコンサルタント: 0,
  };
  const aptMax: Record<Role, number> = {
    ITストラテジスト: 0,
    ビジネスアナリスト: 0,
    社内ITコンサルタント: 0,
  };

  let hasApt = false;
  let totalEarned = 0;
  let totalMax = 0;
  let ngCount = 0;
  const reviewItems: ReviewItem[] = [];

  const targetItems = isStudy
    ? items.filter((it) => answers[it.id] !== undefined)
    : items;

  for (const it of targetItems) {
    const choice = answers[it.id];
    if (it.type === "sjt") {
      const earned = choice !== undefined ? (it.options[choice]?.score ?? 0) : 0;
      domStats[it.domain].earned += earned;
      domStats[it.domain].max += 4;
      totalEarned += earned;
      totalMax += 4;
      if (choice !== undefined && earned === 0) ngCount += 1;
      reviewItems.push({ item: it, choice, earned, max: 4 });
    } else if (it.type === "quant") {
      const earned = choice === it.answer_index ? 4 : 0;
      domStats[it.domain].earned += earned;
      domStats[it.domain].max += 4;
      totalEarned += earned;
      totalMax += 4;
      reviewItems.push({ item: it, choice, earned, max: 4 });
    } else {
      hasApt = true;
      aptMax[it.role] += 5;
      if (choice !== undefined) {
        aptScores[it.role] += choice;
      }
    }
  }

  for (const st of Object.values(domStats)) {
    if (st.max > 0) {
      st.pct = Math.round((st.earned / st.max) * 100);
    }
  }

  const pct = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : null;
  const rankMeta =
    pct !== null
      ? getCareerRank(pct, meta.ranks)
      : {
          code: "適性診断" as const,
          label: "志向測定のみ",
          desc: "行動志向プロファイルを確認してください。",
        };
  const rank =
    pct !== null &&
    ngCount >= 3 &&
    (rankMeta.code === "Lead" || rankMeta.code === "Principal")
      ? `${rankMeta.code}（要レビュー）`
      : rankMeta.code;

  let topAptRole = "-";
  if (hasApt) {
    const sorted = (Object.entries(aptScores) as [Role, number][]).sort(
      (a, b) => b[1] - a[1],
    );
    topAptRole = sorted[0]?.[0] ?? "-";
  }

  const testedDomains = Object.values(domStats)
    .filter((d) => d.max > 0 && d.pct !== null)
    .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0));
  const weakDom = testedDomains[0] ?? null;

  const dateOnly = now.toISOString().slice(0, 10);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const dateStr = `${dateOnly} ${hh}:${mm}`;

  const advice = weakDom
    ? ADVICE_MAP[weakDom.id]
    : "適性スコアを参考に、興味の高いロール教本から着手してください。";

  return {
    date: dateStr,
    dateOnly,
    name: profile.name.trim() || "未入力",
    dept: profile.dept.trim() || "未入力",
    role: profile.role,
    refScore: profile.refScore.trim(),
    modeLabel,
    pct,
    totalEarned,
    totalMax,
    rank,
    rankCode: rankMeta.code,
    rankName: rankMeta.label,
    rankDesc: rankMeta.desc,
    ngCount: totalMax > 0 ? ngCount : null,
    domStats,
    aptScores,
    aptMax,
    hasApt,
    topAptRole,
    weakDom,
    advice,
    reviewItems,
  };
}

function csvCell(value: string | number | null | undefined): string {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export const CSV_HEADERS = [
  "受験者ID",
  "氏名",
  "所属部署",
  "対象ロール",
  "受験日",
  "受験モード",
  "総合スコア(%)",
  "獲得点/満点",
  "キャリアランク",
  "0点NG選択数",
  "財務ROIC(%)",
  "業務データ(%)",
  "技術AI判断(%)",
  "調達危機管理(%)",
  "組織力学PMI(%)",
  "ST志向(点/満点)",
  "BA志向(点/満点)",
  "ITC志向(点/満点)",
  "版Aスコア(比較用)",
  "推奨育成アクション",
  "備考",
] as const;

export function generateResultCsv(result: AssessmentResult): string {
  const ds = result.domStats;
  const formatApt = (role: Role) =>
    result.hasApt
      ? `${result.aptScores[role]}/${result.aptMax[role] || 50}`
      : "";

  const row = [
    "",
    result.name,
    result.dept,
    result.role,
    result.dateOnly,
    result.modeLabel,
    result.pct ?? "",
    result.totalMax > 0 ? `${result.totalEarned}/${result.totalMax}` : "",
    result.rank,
    result.ngCount ?? "",
    ds.dom_a.pct ?? "",
    ds.dom_b.pct ?? "",
    ds.dom_c.pct ?? "",
    ds.dom_d.pct ?? "",
    ds.dom_e.pct ?? "",
    formatApt("ITストラテジスト"),
    formatApt("ビジネスアナリスト"),
    formatApt("社内ITコンサルタント"),
    result.refScore,
    result.advice,
    "ゼロベース新規版（250項目倍増版・全問学習対応）",
  ];

  return `\uFEFF${CSV_HEADERS.map(csvCell).join(",")}\r\n${row.map(csvCell).join(",")}\r\n`;
}
