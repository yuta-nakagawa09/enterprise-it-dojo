export type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "code"; value: string };

export interface HeadingBlock {
  type: "heading";
  level: 1 | 2 | 3 | 4;
  text: string;
  id: string;
}

export interface ParagraphBlock {
  type: "paragraph";
  tokens: InlineToken[];
}

export interface ListBlock {
  type: "unordered-list" | "ordered-list";
  items: InlineToken[][];
}

export interface TableBlock {
  type: "table";
  headers: InlineToken[][];
  rows: InlineToken[][][];
}

export interface ImageBlock {
  type: "image";
  alt: string;
  src: string;
}

export interface BlockquoteBlock {
  type: "blockquote";
  tokens: InlineToken[];
}

export interface HrBlock {
  type: "hr";
}

export type MarkdownBlock =
  | HeadingBlock
  | ParagraphBlock
  | ListBlock
  | TableBlock
  | ImageBlock
  | BlockquoteBlock
  | HrBlock;

export function parseInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const raw = match[0];
    if (start > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, start) });
    }
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else {
      tokens.push({ type: "text", value: raw });
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }
  return tokens;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  return splitTableRow(trimmed).every((cell) => /^:?-{2,}:?$/.test(cell));
}

function isSafeImageSrc(src: string): boolean {
  if (src.includes("..")) return false;
  return /^\/(?:diagrams|images)\/[a-zA-Z0-9._-]+$/.test(src);
}

function headingSlug(text: string, index: number): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
  return cleaned.length > 0 ? `sec-${index}-${cleaned.slice(0, 32)}` : `sec-${index}`;
}

export function parseMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;
  let headingCounter = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (trimmed.length === 0) {
      i += 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch && headingMatch[1] && headingMatch[2]) {
      const level = Math.min(4, Math.max(1, headingMatch[1].length)) as
        | 1
        | 2
        | 3
        | 4;
      const text = headingMatch[2].trim();
      headingCounter += 1;
      blocks.push({
        type: "heading",
        level,
        text,
        id: headingSlug(text, headingCounter),
      });
      i += 1;
      continue;
    }

    const imageMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (imageMatch && imageMatch[2]) {
      const src = imageMatch[2].trim();
      if (isSafeImageSrc(src)) {
        blocks.push({
          type: "image",
          alt: (imageMatch[1] ?? "").trim(),
          src,
        });
      }
      i += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const qLine = (lines[i] ?? "").trim();
        if (!qLine.startsWith(">")) break;
        quoteLines.push(qLine.replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({
        type: "blockquote",
        tokens: parseInline(quoteLines.join(" ")),
      });
      continue;
    }

    const nextLine = (lines[i + 1] ?? "").trim();
    if (trimmed.includes("|") && isTableSeparator(nextLine)) {
      const headers = splitTableRow(trimmed).map((cell) => parseInline(cell));
      i += 2;
      const rows: InlineToken[][][] = [];
      while (i < lines.length) {
        const rowLine = (lines[i] ?? "").trim();
        if (!rowLine || !rowLine.includes("|")) break;
        rows.push(splitTableRow(rowLine).map((cell) => parseInline(cell)));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length) {
        const listLine = (lines[i] ?? "").trim();
        const itemMatch = /^[-*]\s+(.+)$/.exec(listLine);
        if (!itemMatch || !itemMatch[1]) break;
        items.push(parseInline(itemMatch[1].trim()));
        i += 1;
      }
      blocks.push({ type: "unordered-list", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length) {
        const listLine = (lines[i] ?? "").trim();
        const itemMatch = /^\d+\.\s+(.+)$/.exec(listLine);
        if (!itemMatch || !itemMatch[1]) break;
        items.push(parseInline(itemMatch[1].trim()));
        i += 1;
      }
      blocks.push({ type: "ordered-list", items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const pLine = (lines[i] ?? "").trim();
      if (
        pLine.length === 0 ||
        /^#{1,4}\s+/.test(pLine) ||
        /^---+$/.test(pLine) ||
        /^!\[/.test(pLine) ||
        pLine.startsWith(">") ||
        /^[-*]\s+/.test(pLine) ||
        /^\d+\.\s+/.test(pLine)
      ) {
        break;
      }
      paraLines.push(pLine);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: "paragraph",
        tokens: parseInline(paraLines.join(" ")),
      });
    } else {
      i += 1;
    }
  }

  return blocks;
}

export function extractToc(blocks: readonly MarkdownBlock[]): HeadingBlock[] {
  return blocks.filter(
    (block): block is HeadingBlock =>
      block.type === "heading" && block.level <= 2,
  );
}
