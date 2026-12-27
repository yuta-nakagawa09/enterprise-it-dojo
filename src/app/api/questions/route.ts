import { NextRequest, NextResponse } from "next/server";
import { getQuestionBank } from "@/lib/content-loader";
import { enforceApiRateLimit } from "@/lib/rate-limit";
import { QuestionsQuerySchema } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  const limited = enforceApiRateLimit(req, "questions");
  if (limited) return limited;

  const searchParams = req.nextUrl.searchParams;
  const parsed = QuestionsQuerySchema.safeParse({
    type: searchParams.get("type") ?? undefined,
    domain: searchParams.get("domain") ?? undefined,
    difficulty: searchParams.get("difficulty") ?? undefined,
    q: searchParams.get("q") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid query parameters",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const bank = getQuestionBank();
  const { type = "all", domain, difficulty, q } = parsed.data;
  const query = (q ?? "").trim().toLowerCase();

  const sjt =
    type === "all" || type === "sjt"
      ? bank.sjt.filter((item) => {
          if (domain && item.domain !== domain) return false;
          if (difficulty && item.difficulty !== difficulty) return false;
          if (query.length > 0) {
            const hay =
              `${item.id} ${item.domain_label} ${item.role_focus} ${item.scenario} ${item.question} ${item.key_takeaway}`.toLowerCase();
            if (!hay.includes(query)) return false;
          }
          return true;
        })
      : [];

  const quant =
    type === "all" || type === "quant"
      ? bank.quant.filter((item) => {
          if (domain && item.domain !== domain) return false;
          if (difficulty && item.difficulty !== difficulty) return false;
          if (query.length > 0) {
            const hay =
              `${item.id} ${item.domain_label} ${item.question} ${item.key_takeaway}`.toLowerCase();
            if (!hay.includes(query)) return false;
          }
          return true;
        })
      : [];

  const aptitude =
    (type === "all" || type === "apt") && !domain && !difficulty
      ? bank.aptitude.filter((item) => {
          if (query.length > 0) {
            const hay = `${item.id} ${item.role} ${item.text}`.toLowerCase();
            if (!hay.includes(query)) return false;
          }
          return true;
        })
      : [];

  return NextResponse.json(
    {
      meta: bank.meta,
      count: sjt.length + quant.length + aptitude.length,
      sjt,
      quant,
      aptitude,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300",
      },
    },
  );
}
