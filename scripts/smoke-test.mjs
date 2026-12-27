import { spawn } from "node:child_process";

const port = Number(process.env.SMOKE_PORT ?? "3108");
const baseUrl = `http://127.0.0.1:${port}`;

async function waitForHealth(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return res;
    } catch {
      // Server still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Smoke assertion failed: ${message}`);
  }
}

function assertSecurityHeaders(res, routeLabel) {
  assert(
    Boolean(res.headers.get("strict-transport-security")),
    `${routeLabel} missing Strict-Transport-Security`,
  );
  assert(
    res.headers.get("x-frame-options") === "DENY",
    `${routeLabel} missing X-Frame-Options: DENY`,
  );
  assert(
    res.headers.get("x-content-type-options") === "nosniff",
    `${routeLabel} missing X-Content-Type-Options: nosniff`,
  );
  assert(
    Boolean(res.headers.get("referrer-policy")),
    `${routeLabel} missing Referrer-Policy`,
  );
  assert(
    res.headers.get("cross-origin-opener-policy") === "same-origin",
    `${routeLabel} missing Cross-Origin-Opener-Policy: same-origin`,
  );
  assert(
    res.headers.get("cross-origin-resource-policy") === "same-origin",
    `${routeLabel} missing Cross-Origin-Resource-Policy: same-origin`,
  );
  assert(
    Boolean(res.headers.get("permissions-policy")),
    `${routeLabel} missing Permissions-Policy`,
  );
  assert(
    Boolean(res.headers.get("content-security-policy")),
    `${routeLabel} missing Content-Security-Policy`,
  );
}

async function main() {
  const child = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production" },
    },
  );

  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  try {
    const healthRes = await waitForHealth();
    assertSecurityHeaders(healthRes, "GET /api/health");
    assert(
      healthRes.headers.get("cache-control")?.includes("no-store"),
      "GET /api/health missing Cache-Control: no-store",
    );
    const health = await healthRes.json();
    assert(health.status === "ok", "health.status should be ok");
    assert(health.counts.totalQuestions === 290, `expected 290 questions, got ${health.counts.totalQuestions}`);
    assert(health.counts.curriculumDocs === 3, `expected 3 docs, got ${health.counts.curriculumDocs}`);
    assert(health.counts.simulationCases === 12, `expected 12 cases, got ${health.counts.simulationCases}`);

    const pages = [
      "/",
      "/curriculum",
      "/curriculum/it-strategist",
      "/curriculum/business-analyst",
      "/curriculum/it-consultant",
      "/cases",
      "/study",
      "/assessment",
    ];
    for (const p of pages) {
      const res = await fetch(`${baseUrl}${p}`);
      assert(res.status === 200, `GET ${p} returned ${res.status}`);
      assertSecurityHeaders(res, `GET ${p}`);
      const html = await res.text();
      assert(html.includes("エンタープライズIT実戦道場"), `GET ${p} missing brand title`);
    }

    const qDomRes = await fetch(`${baseUrl}/api/questions?domain=dom_a`);
    assert(qDomRes.status === 200, `GET /api/questions?domain=dom_a returned ${qDomRes.status}`);
    const qDomBody = await qDomRes.json();
    assert(qDomBody.count === 52, `expected 52 dom_a questions, got ${qDomBody.count}`);

    const qLongRes = await fetch(`${baseUrl}/api/questions?q=${"a".repeat(201)}`);
    assert(qLongRes.status === 400, `expected 400 for 201-char q, got ${qLongRes.status}`);

    const qInvalidDomRes = await fetch(`${baseUrl}/api/questions?domain=invalid`);
    assert(qInvalidDomRes.status === 400, `expected 400 for invalid domain, got ${qInvalidDomRes.status}`);

    const currMissingRes = await fetch(`${baseUrl}/api/curriculum?slug=unknown-doc`);
    assert(currMissingRes.status === 404, `expected 404 for unknown slug, got ${currMissingRes.status}`);

    const casesRes = await fetch(`${baseUrl}/api/cases`);
    assert(casesRes.status === 200, `GET /api/cases returned ${casesRes.status}`);
    assert(
      casesRes.headers.get("cache-control")?.includes("s-maxage=300"),
      "GET /api/cases missing Cache-Control header",
    );
    const casesBody = await casesRes.json();
    assert(casesBody.count === 12, `expected 12 cases, got ${casesBody.count}`);

    const iconRes = await fetch(`${baseUrl}/icon.svg`);
    assert(iconRes.status === 200, `icon.svg returned ${iconRes.status}`);

    console.log(
      JSON.stringify(
        {
          status: "ok",
          port,
          health,
          pagesChecked: pages.length,
          securityChecks: {
            headers: "ok",
            questionsLongQuery400: qLongRes.status,
            questionsInvalidDomain400: qInvalidDomRes.status,
            curriculumUnknown404: currMissingRes.status,
          },
          domAQuestions: qDomBody.count,
          casesCount: casesBody.count,
          iconStatus: iconRes.status,
        },
        null,
        2,
      ),
    );
  } finally {
    if (!child.killed && child.exitCode === null) {
      child.kill("SIGTERM");
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          if (child.exitCode === null) child.kill("SIGKILL");
          resolve();
        }, 3000);
        child.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    if (stderr.trim().length > 0 && process.exitCode) {
      console.error(stderr);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
