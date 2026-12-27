import { NextRequest, NextResponse } from "next/server";
import {
  DIAGRAMS,
  getCurriculumDocBySlug,
  getCurriculumDocs,
} from "@/lib/content-loader";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  if (slug !== null && slug.length > 0) {
    if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
      return NextResponse.json(
        { error: "Invalid curriculum slug format" },
        { status: 400 },
      );
    }
    const doc = getCurriculumDocBySlug(slug);
    if (!doc) {
      return NextResponse.json(
        { error: "Curriculum document not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ doc, diagrams: DIAGRAMS });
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

  return NextResponse.json({
    count: docs.length,
    docs,
    diagrams: DIAGRAMS,
  });
}
