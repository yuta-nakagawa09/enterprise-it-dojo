"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2, X } from "lucide-react";
import type { DiagramAsset } from "@/lib/content-loader";

export function DiagramGallery({
  diagrams,
}: {
  diagrams: readonly DiagramAsset[];
}) {
  const [selected, setSelected] = useState<DiagramAsset | null>(null);

  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        {diagrams.map((diagram) => (
          <div
            key={diagram.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <button
              type="button"
              onClick={() => setSelected(diagram)}
              className="group relative block w-full overflow-hidden bg-slate-100 text-left"
            >
              <Image
                src={diagram.src}
                alt={diagram.title}
                width={diagram.width}
                height={diagram.height}
                className="h-auto w-full object-contain transition group-hover:scale-[1.01]"
              />
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/85 px-2.5 py-1.5 text-xs font-semibold text-white">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                拡大表示
              </span>
            </button>
            <div className="p-4">
              <h3 className="text-sm font-extrabold text-slate-900">
                {diagram.title}
              </h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                {diagram.caption}
              </p>
            </div>
          </div>
        ))}
      </div>

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-5xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  {selected.title}
                </h3>
                <p className="text-xs text-slate-500">{selected.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                aria-label="閉じる"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <Image
              src={selected.src}
              alt={selected.title}
              width={selected.width}
              height={selected.height}
              className="h-auto w-full rounded-xl border border-slate-200 object-contain"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
