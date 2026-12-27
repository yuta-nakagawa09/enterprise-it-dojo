import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getQuestions } from "@/app/api/questions/route";
import { GET as getCurriculum } from "@/app/api/curriculum/route";
import { GET as getCases } from "@/app/api/cases/route";

describe("API routes", () => {
  it("GET /api/health returns exact counts", async () => {
    const res = await getHealth(new NextRequest("http://localhost/api/health"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.counts.totalQuestions).toBe(290);
    expect(body.counts.curriculumDocs).toBe(3);
    expect(body.counts.simulationCases).toBe(12);
  });

  it("GET /api/questions validates params and filters by domain", async () => {
    const okRes = await getQuestions(
      new NextRequest("http://localhost/api/questions?domain=dom_a"),
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.count).toBe(52);

    const badDomain = await getQuestions(
      new NextRequest("http://localhost/api/questions?domain=dom_z"),
    );
    expect(badDomain.status).toBe(400);

    const longQuery = await getQuestions(
      new NextRequest(`http://localhost/api/questions?q=${"a".repeat(201)}`),
    );
    expect(longQuery.status).toBe(400);
  });

  it("GET /api/curriculum handles index, valid slug, and missing slug", async () => {
    const idxRes = await getCurriculum(
      new NextRequest("http://localhost/api/curriculum"),
    );
    expect(idxRes.status).toBe(200);
    const idxBody = await idxRes.json();
    expect(idxBody.count).toBe(3);

    const missingRes = await getCurriculum(
      new NextRequest("http://localhost/api/curriculum?slug=does-not-exist"),
    );
    expect(missingRes.status).toBe(404);
  });

  it("GET /api/cases returns all 12 cases and filters by role", async () => {
    const allRes = await getCases(new NextRequest("http://localhost/api/cases"));
    expect(allRes.status).toBe(200);
    const allBody = await allRes.json();
    expect(allBody.count).toBe(12);

    const roleRes = await getCases(
      new NextRequest(
        "http://localhost/api/cases?role=" +
          encodeURIComponent("ITストラテジスト"),
      ),
    );
    expect(roleRes.status).toBe(200);
    const roleBody = await roleRes.json();
    expect(roleBody.count).toBe(3);
  });
});
