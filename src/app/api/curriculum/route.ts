import { NextRequest, NextResponse } from "next/server";
import {
  getCurriculumDocBySlug,
  getCurriculumDocs,
} from "@/lib/content-loader";
import { enforceApiRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const limited = enforceApiRateLimit(req, "curriculum");
  if (limited) return limited;

  const slug = req.nextUrl.searchParams.get("slug");
  if (slug !== null && slug.length > 0) {
    if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
      return NextResponse.json(
        { error: "Invalid curriculum slug format" },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const doc = getCurriculumDocBySlug(slug);
    if (!doc) {
      return NextResponse.json(
        { error: "Curriculum document not found" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { doc },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
    );
  }

  const docs = getCurriculumDocs().map((doc) => ({
    slug: doc.slug,
    code: doc.code,
    title: doc.title,
    shortTitle: doc.shortTitle,
    category: doc.category,
    role: doc.role,
    domainIds: doc.domainIds,
    summary: doc.summary,
    readMinutes: doc.readMinutes,
  }));

  return NextResponse.json(
    {
      count: docs.length,
      docs,
    },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
