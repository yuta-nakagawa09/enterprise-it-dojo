import { NextRequest, NextResponse } from "next/server";
import { getSimulationCases } from "@/lib/content-loader";
import { enforceApiRateLimit } from "@/lib/rate-limit";
import { CasesQuerySchema } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  const limited = enforceApiRateLimit(req, "cases");
  if (limited) return limited;

  const searchParams = req.nextUrl.searchParams;
  const parsed = CasesQuerySchema.safeParse({
    role: searchParams.get("role") ?? undefined,
    domain: searchParams.get("domain") ?? undefined,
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

  const data = getSimulationCases();
  const { role, domain } = parsed.data;
  const cases = data.cases.filter((c) => {
    if (role && c.role !== role) return false;
    if (domain && !c.domains.includes(domain)) return false;
    return true;
  });

  return NextResponse.json(
    {
      title: data.title,
      count: cases.length,
      rubric: data.rubric,
      cases,
    },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
