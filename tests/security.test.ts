import { afterEach, describe, expect, it, vi } from "vitest";
import { getQuestionBank } from "@/lib/content-loader";
import { parseMarkdown } from "@/lib/markdown-parser";
import { generateResultCsv, scoreAssessment } from "@/lib/quiz-engine";
import { createRateLimiter, extractClientIp } from "@/lib/rate-limit";
import {
  loadCaseWorkspace,
  loadHistory,
  loadStudyRecords,
  loadWeakIds,
} from "@/lib/storage";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("security defenses", () => {
  it("enforces sliding rate limit window and extracts client IP safely", () => {
    let nowMs = 1_000;
    const limiter = createRateLimiter({
      windowMs: 60_000,
      maxRequests: 2,
      now: () => nowMs,
    });

    expect(limiter.check("health:1.2.3.4")).toMatchObject({
      allowed: true,
      remaining: 1,
    });
    expect(limiter.check("health:1.2.3.4")).toMatchObject({
      allowed: true,
      remaining: 0,
    });
    const blocked = limiter.check("health:1.2.3.4");
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    }

    nowMs += 60_001;
    expect(limiter.check("health:1.2.3.4").allowed).toBe(true);

    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
    });
    expect(extractClientIp(headers)).toBe("203.0.113.10");
  });

  it("neutralizes spreadsheet formula injection (CWE-1236) in CSV export", () => {
    const bank = getQuestionBank();
    const res = scoreAssessment(
      bank.sjt.slice(0, 1),
      {},
      bank.meta,
      {
        name: "=CMD|' /C calc'!A0",
        dept: "+SUM(1,2)",
        role: "-2+3",
        refScore: "@IMPORTXML",
      },
      "テスト",
      { now: new Date("2026-12-27T09:00:00Z") },
    );
    const csv = generateResultCsv(res);
    expect(csv).toContain(`"'=CMD|' /C calc'!A0"`);
    expect(csv).toContain(`"'+SUM(1,2)"`);
    expect(csv).toContain(`"'-2+3"`);
    expect(csv).toContain(`"'@IMPORTXML"`);
  });

  it("blocks external, javascript:, and traversal image sources in Markdown", () => {
    const md = [
      "![ok](/diagrams/matrix.png)",
      "![ext](https://evil.example/tracker.png)",
      "![js](javascript:alert(1))",
      "![trav](/diagrams/../secret.png)",
      "![dots](/diagrams/..)",
    ].join("\n\n");
    const blocks = parseMarkdown(md);
    const images = blocks.filter((b) => b.type === "image");
    expect(images).toHaveLength(1);
    expect(images[0]?.src).toBe("/diagrams/matrix.png");
  });

  it("sanitizes corrupt JSON and blocks prototype-pollution keys in storage helpers", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    });

    store.set("it_dojo_history_v1", "{invalid-json");
    expect(loadHistory()).toEqual([]);

    store.set(
      "it_dojo_weak_v1",
      JSON.stringify(["SA-01", "__proto__", "../bad", 123, "QA-01"]),
    );
    expect(loadWeakIds()).toEqual(["SA-01", "QA-01"]);

    store.set(
      "it_dojo_study_v1",
      '{"__proto__":{"polluted":true},"SA-01":{"lastScore":4,"bestScore":4,"attempts":1,"mastered":true,"bookmarked":false,"lastChoice":0},"BAD":{"lastScore":"nope"}}',
    );
    const study = loadStudyRecords();
    expect(Object.keys(study)).toEqual(["SA-01"]);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    store.set(
      "it_dojo_cases_v1",
      '{"__proto__":{"polluted":true},"case-a":{"notes":"memo","scores":{"__proto__":5,"financial_reality":4},"updatedAt":"2026-12-27"}}',
    );
    const cases = loadCaseWorkspace();
    expect(Object.keys(cases)).toEqual(["case-a"]);
    expect(Object.keys(cases["case-a"]?.scores ?? {})).toEqual([
      "financial_reality",
    ]);
  });
});
