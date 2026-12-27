import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");

const DANGEROUS_SINKS = [
  { name: "dangerouslySetInnerHTML", regex: /\bdangerouslySetInnerHTML\b/ },
  { name: "innerHTML", regex: /\.innerHTML\s*=/ },
  { name: "eval(", regex: /\beval\s*\(/ },
  { name: "new Function(", regex: /\bnew\s+Function\s*\(/ },
  { name: "child_process", regex: /["'](?:node:)?child_process["']/ },
];

const SECRET_PATTERNS = [
  { name: "OpenRouter API key", regex: /sk-or-[0-9A-Za-z_-]{16,}/ },
  { name: "Google API key", regex: /AIza[0-9A-Za-z_-]{20,}/ },
  { name: "Groq API key", regex: /gsk_[0-9A-Za-z]{20,}/ },
  { name: "GitHub classic PAT", regex: /ghp_[0-9A-Za-z]{20,}/ },
  { name: "GitHub fine-grained PAT", regex: /github_pat_[0-9A-Za-z_]{20,}/ },
  {
    name: "Exposed NEXT_PUBLIC secret env var",
    regex: /\bNEXT_PUBLIC_[A-Z0-9_]*(?:API_KEY|SECRET|TOKEN)\b/,
  },
];

const REQUIRED_HEADERS = [
  "X-Frame-Options",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Content-Security-Policy",
];

function collectFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

const findings = [];

const sourceFiles = collectFiles(srcDir).filter((filePath) =>
  /\.(?:ts|tsx|js|jsx|mjs)$/.test(filePath),
);
for (const filePath of sourceFiles) {
  const relPath = path.relative(rootDir, filePath);
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);

  lines.forEach((line, index) => {
    for (const rule of DANGEROUS_SINKS) {
      if (rule.regex.test(line)) {
        findings.push({
          type: "dangerous-sink",
          rule: rule.name,
          file: relPath,
          line: index + 1,
        });
      }
    }
    for (const rule of SECRET_PATTERNS) {
      if (rule.regex.test(line)) {
        findings.push({
          type: "secret-pattern",
          rule: rule.name,
          file: relPath,
          line: index + 1,
        });
      }
    }
  });
}

const nextConfigPath = path.join(rootDir, "next.config.ts");
const nextConfigContent = fs.readFileSync(nextConfigPath, "utf8");
for (const header of REQUIRED_HEADERS) {
  if (!nextConfigContent.includes(header)) {
    findings.push({
      type: "missing-security-header",
      rule: header,
      file: "next.config.ts",
      line: 1,
    });
  }
}

const gitignorePath = path.join(rootDir, ".gitignore");
const gitignoreContent = fs.readFileSync(gitignorePath, "utf8");
if (!gitignoreContent.includes(".env*.local")) {
  findings.push({
    type: "gitignore-gap",
    rule: "missing .env*.local in .gitignore",
    file: ".gitignore",
    line: 1,
  });
}

try {
  const tracked = execFileSync("git", ["ls-files"], {
    cwd: rootDir,
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .filter(Boolean);

  for (const file of tracked) {
    if (/(^|\/)\.env($|\.(?!example$).+)/.test(file)) {
      findings.push({
        type: "tracked-env-file",
        rule: "sensitive env file tracked in git",
        file,
        line: 1,
      });
    }
  }
} catch {
  // Skip when .git metadata unavailable
}

const workflowsDir = path.join(rootDir, ".github", "workflows");
const workflowFiles = collectFiles(workflowsDir).filter((filePath) =>
  /\.ya?ml$/.test(filePath),
);
let checkedUsesCount = 0;

for (const filePath of workflowFiles) {
  const relPath = path.relative(rootDir, filePath);
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);

  lines.forEach((line, index) => {
    const match = /^\s*(?:-\s*)?uses:\s*([^\s#]+)/.exec(line);
    if (!match || !match[1]) return;
    checkedUsesCount += 1;
    const actionRef = match[1].replace(/^["']|["']$/g, "");
    if (!actionRef.startsWith("./") && !/@[0-9a-f]{40}$/.test(actionRef)) {
      findings.push({
        type: "unpinned-github-action",
        rule: `action must be pinned to a 40-hex commit SHA: ${actionRef}`,
        file: relPath,
        line: index + 1,
      });
    }
  });
}

if (findings.length > 0) {
  console.error(
    JSON.stringify({ status: "failed", findingsCount: findings.length, findings }, null, 2),
  );
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      status: "ok",
      scannedSourceFiles: sourceFiles.length,
      scannedWorkflowFiles: workflowFiles.length,
      checkedWorkflowActions: checkedUsesCount,
      requiredHeadersChecked: REQUIRED_HEADERS,
      findingsCount: 0,
    },
    null,
    2,
  ),
);
