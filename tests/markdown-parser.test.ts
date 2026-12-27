import { describe, expect, it } from "vitest";
import { extractToc, parseInline, parseMarkdown } from "@/lib/markdown-parser";

describe("markdown parser", () => {
  it("parses headings, lists, tables, blockquotes, and safe diagram images", () => {
    const md = [
      "## セクション1",
      "",
      "これは **重要** な `ROIC` の解説です。",
      "",
      "![マトリクス図](/diagrams/domain-role-matrix.png)",
      "![危険画像](javascript:alert(1))",
      "",
      "| 列A | 列B |",
      "| --- | --- |",
      "| 値1 | 値2 |",
      "",
      "> 引用メモ",
      "",
      "- 箇条書き1",
      "- 箇条書き2",
    ].join("\n");

    const blocks = parseMarkdown(md);
    const toc = extractToc(blocks);

    expect(toc).toHaveLength(1);
    expect(toc[0]?.text).toBe("セクション1");

    const images = blocks.filter((b) => b.type === "image");
    expect(images).toHaveLength(1);
    expect(images[0]?.src).toBe("/diagrams/domain-role-matrix.png");

    const tables = blocks.filter((b) => b.type === "table");
    expect(tables).toHaveLength(1);
    expect(tables[0]?.rows).toHaveLength(1);

    const inline = parseInline("**bold** and `code`");
    expect(inline.map((t) => t.type)).toEqual(["bold", "text", "code"]);
  });
});
