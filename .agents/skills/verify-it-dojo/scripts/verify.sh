#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
PORT="${VERIFY_PORT:-3112}"
BASE_URL="http://127.0.0.1:${PORT}"
EVIDENCE_DIR="${ROOT_DIR}/.verify-evidence"
EVIDENCE_FILE="${EVIDENCE_DIR}/latest.json"
SERVER_LOG="${EVIDENCE_DIR}/server.log"

mkdir -p "${EVIDENCE_DIR}"
cd "${ROOT_DIR}"

if [[ ! -f ".next/BUILD_ID" ]]; then
  echo "[verify] .next/BUILD_ID missing; running npm run build..."
  npm run build
fi

node "./node_modules/next/dist/bin/next" start -H 127.0.0.1 -p "${PORT}" >"${SERVER_LOG}" 2>&1 &
SERVER_PID=$!

cleanup() {
  if kill -0 "${SERVER_PID}" 2>/dev/null; then
    kill "${SERVER_PID}" 2>/dev/null || true
    for _ in $(seq 1 15); do
      if ! kill -0 "${SERVER_PID}" 2>/dev/null; then
        break
      fi
      sleep 0.2
    done
    if kill -0 "${SERVER_PID}" 2>/dev/null; then
      kill -9 "${SERVER_PID}" 2>/dev/null || true
    fi
  fi
}
trap cleanup EXIT

READY=0
for _ in $(seq 1 60); do
  if curl -sf "${BASE_URL}/api/health" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 0.5
done

if [[ "${READY}" -ne 1 ]]; then
  echo "[verify] ERROR: server did not become ready at ${BASE_URL}/api/health" >&2
  cat "${SERVER_LOG}" >&2 || true
  exit 1
fi

export BASE_URL EVIDENCE_FILE PORT
node - <<'NODE'
const fs = require("node:fs");

const baseUrl = process.env.BASE_URL;
const evidenceFile = process.env.EVIDENCE_FILE;
const port = Number(process.env.PORT);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function assertHeaders(res, label) {
  assert(Boolean(res.headers.get("strict-transport-security")), `${label} missing Strict-Transport-Security`);
  assert(res.headers.get("x-frame-options") === "DENY", `${label} missing X-Frame-Options: DENY`);
  assert(res.headers.get("x-content-type-options") === "nosniff", `${label} missing nosniff`);
  assert(Boolean(res.headers.get("referrer-policy")), `${label} missing Referrer-Policy`);
  assert(res.headers.get("cross-origin-opener-policy") === "same-origin", `${label} missing COOP: same-origin`);
  assert(res.headers.get("cross-origin-resource-policy") === "same-origin", `${label} missing CORP: same-origin`);
  assert(Boolean(res.headers.get("permissions-policy")), `${label} missing Permissions-Policy`);
  assert(Boolean(res.headers.get("content-security-policy")), `${label} missing Content-Security-Policy`);
}

(async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert(healthRes.status === 200, "GET /api/health failed");
  assertHeaders(healthRes, "GET /api/health");
  assert(healthRes.headers.get("cache-control")?.includes("no-store"), "GET /api/health missing no-store");
  const health = await healthRes.json();
  assert(health.status === "ok", "health.status !== ok");
  assert(health.counts.totalQuestions === 290, "expected 290 questions");
  assert(health.counts.curriculumDocs === 3, "expected 3 docs");
  assert(health.counts.simulationCases === 12, "expected 12 cases");

  const pagePaths = [
    "/",
    "/curriculum",
    "/curriculum/it-strategist",
    "/curriculum/business-analyst",
    "/curriculum/it-consultant",
    "/cases",
    "/study",
    "/assessment",
  ];
  const pageStatuses = {};
  for (const p of pagePaths) {
    const res = await fetch(`${baseUrl}${p}`);
    assert(res.status === 200, `GET ${p} returned ${res.status}`);
    assertHeaders(res, `GET ${p}`);
    const html = await res.text();
    assert(html.includes("エンタープライズIT実戦道場"), `GET ${p} missing brand title`);
    pageStatuses[p] = res.status;
  }

  const qRes = await fetch(`${baseUrl}/api/questions?domain=dom_a&difficulty=Lead`);
  assert(qRes.status === 200, "GET /api/questions filtered failed");
  const qBody = await qRes.json();
  assert(qBody.count >= 1, "filtered questions returned 0");

  const qLongRes = await fetch(`${baseUrl}/api/questions?q=${"x".repeat(201)}`);
  assert(qLongRes.status === 400, `Expected 400 for long q, got ${qLongRes.status}`);

  const qBadDomRes = await fetch(`${baseUrl}/api/questions?domain=invalid`);
  assert(qBadDomRes.status === 400, `Expected 400 for invalid domain, got ${qBadDomRes.status}`);

  const cRes = await fetch(`${baseUrl}/api/curriculum?slug=it-strategist`);
  assert(cRes.status === 200, "GET /api/curriculum?slug=it-strategist failed");
  const cBody = await cRes.json();
  assert(cBody.doc.code === "11", "unexpected doc code");

  const cRemoved = await fetch(`${baseUrl}/api/curriculum?slug=zero-base-design`);
  assert(cRemoved.status === 404, `Expected 404 for removed slug, got ${cRemoved.status}`);

  const casesRes = await fetch(`${baseUrl}/api/cases`);
  assert(casesRes.status === 200, "GET /api/cases failed");
  const casesBody = await casesRes.json();
  assert(casesBody.count === 12, `Expected 12 cases, got ${casesBody.count}`);

  const iconRes = await fetch(`${baseUrl}/icon.svg`);
  assert(iconRes.status === 200, `GET /icon.svg returned ${iconRes.status}`);

  const evidence = {
    verifiedAt: new Date().toISOString(),
    status: "passed",
    port,
    health,
    pageStatuses,
    iconStatus: iconRes.status,
    apiChecks: {
      filteredQuestionsCount: qBody.count,
      longQueryStatus: qLongRes.status,
      invalidDomainStatus: qBadDomRes.status,
      curriculumRemovedStatus: cRemoved.status,
      casesCount: casesBody.count,
    },
    securityHeadersVerified: true,
  };

  fs.writeFileSync(evidenceFile, JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify(evidence, null, 2));
})().catch((err) => {
  console.error("[verify] FAILED:", err);
  process.exit(1);
});
NODE

echo "[verify] Evidence saved to ${EVIDENCE_FILE}"
