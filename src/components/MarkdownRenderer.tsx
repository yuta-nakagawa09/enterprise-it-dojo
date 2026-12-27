import Image from "next/image";
import { parseMarkdown, type InlineToken } from "@/lib/markdown-parser";

function renderInline(tokens: readonly InlineToken[]) {
  return tokens.map((token, idx) => {
    if (token.type === "bold") {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {token.value}
        </strong>
      );
    }
    if (token.type === "code") {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.88em] text-slate-800"
        >
          {token.value}
        </code>
      );
    }
    return <span key={idx}>{token.value}</span>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const blocks = parseMarkdown(content);

  return (
    <div className="space-y-4 text-sm leading-7 text-slate-700 sm:text-[15px]">
      {blocks.map((block, idx) => {
        if (block.type === "hr") {
          return <hr key={idx} className="my-6 border-slate-200" />;
        }

        if (block.type === "heading") {
          if (block.level === 1) {
            return (
              <h1
                key={idx}
                id={block.id}
                className="scroll-mt-24 pt-4 text-2xl font-extrabold tracking-tight text-slate-900"
              >
                {block.text}
              </h1>
            );
          }
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                id={block.id}
                className="scroll-mt-24 border-l-4 border-emerald-600 pt-2 pl-3 text-lg font-extrabold text-slate-900 sm:text-xl"
              >
                {block.text}
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3
                key={idx}
                id={block.id}
                className="scroll-mt-24 pt-2 text-base font-bold text-slate-900"
              >
                {block.text}
              </h3>
            );
          }
          return (
            <h4
              key={idx}
              id={block.id}
              className="scroll-mt-24 pt-1 text-sm font-bold text-slate-800"
            >
              {block.text}
            </h4>
          );
        }

        if (block.type === "paragraph") {
          return <p key={idx}>{renderInline(block.tokens)}</p>;
        }

        if (block.type === "blockquote") {
          return (
            <blockquote
              key={idx}
              className="rounded-r-lg border-l-4 border-sky-500 bg-sky-50/80 px-4 py-3 text-sm text-slate-700"
            >
              {renderInline(block.tokens)}
            </blockquote>
          );
        }

        if (block.type === "unordered-list") {
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-6 marker:text-emerald-600">
              {block.items.map((tokens, itemIdx) => (
                <li key={itemIdx}>{renderInline(tokens)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === "ordered-list") {
          return (
            <ol key={idx} className="list-decimal space-y-1.5 pl-6 marker:font-bold marker:text-slate-700">
              {block.items.map((tokens, itemIdx) => (
                <li key={itemIdx}>{renderInline(tokens)}</li>
              ))}
            </ol>
          );
        }

        if (block.type === "image") {
          return (
            <figure
              key={idx}
              className="my-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <Image
                src={block.src}
                alt={block.alt || "図表"}
                width={1800}
                height={1100}
                className="h-auto w-full object-contain"
              />
              {block.alt ? (
                <figcaption className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-center text-xs font-medium text-slate-600">
                  {block.alt}
                </figcaption>
              ) : null}
            </figure>
          );
        }

        if (block.type === "table") {
          return (
            <div
              key={idx}
              className="my-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs"
            >
              <table className="min-w-full border-collapse text-left text-xs sm:text-sm">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    {block.headers.map((headerTokens, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-3.5 py-2.5 font-semibold whitespace-nowrap"
                      >
                        {renderInline(headerTokens)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={rIdx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                    >
                      {row.map((cellTokens, cIdx) => (
                        <td key={cIdx} className="px-3.5 py-2.5 align-top text-slate-700">
                          {renderInline(cellTokens)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
