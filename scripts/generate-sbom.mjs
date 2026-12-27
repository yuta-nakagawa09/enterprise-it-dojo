import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const outDir = path.join(rootDir, ".verify-evidence");
const outPath = path.join(outDir, "sbom.cdx.json");

fs.mkdirSync(outDir, { recursive: true });

const raw = execFileSync(
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["sbom", "--sbom-format=cyclonedx", "--omit=dev"],
  {
    cwd: rootDir,
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  },
);

const sbom = JSON.parse(raw);

if (sbom.bomFormat !== "CycloneDX") {
  throw new Error(`Unexpected SBOM format: ${String(sbom.bomFormat)}`);
}
const components = Array.isArray(sbom.components) ? sbom.components : [];
if (components.length === 0) {
  throw new Error("Generated SBOM contains 0 production components");
}

fs.writeFileSync(outPath, `${JSON.stringify(sbom, null, 2)}\n`, "utf8");

console.log(
  JSON.stringify(
    {
      status: "ok",
      bomFormat: sbom.bomFormat,
      specVersion: sbom.specVersion,
      productionComponents: components.length,
      outputPath: path.relative(rootDir, outPath),
    },
    null,
    2,
  ),
);
