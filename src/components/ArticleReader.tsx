"use client";

import { useId, useState } from "react";
import { ChevronDown, Type } from "lucide-react";

interface FaqEntry {
  q: string;
  a: string;
}

interface ArticleReaderProps {
  html: string;
  faqs?: FaqEntry[];
}

type ReadingSize = "standard" | "comfortable";

export default function ArticleReader({ html, faqs = [] }: ArticleReaderProps) {
  const [readingSize, setReadingSize] = useState<ReadingSize>("standard");
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const faqPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const fontSize = readingSize === "comfortable" ? 17 : 15;
  const hasFaqs = faqs.length > 0;

  return (
    <div className="mt-8 max-w-[68ch]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          <Type className="h-3.5 w-3.5" strokeWidth={1.8} />
          阅读设置
        </div>
        <div
          role="group"
          aria-label="选择正文字号"
          className="inline-flex items-center rounded-full bg-slate-100 p-1"
        >
          <button
            type="button"
            aria-pressed={readingSize === "standard"}
            onClick={() => setReadingSize("standard")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              readingSize === "standard"
                ? "bg-white text-obsidian shadow-[0_2px_8px_rgba(15,23,42,0.1)]"
                : "text-slate-500 hover:text-obsidian"
            }`}
          >
            标准字号 15px
          </button>
          <button
            type="button"
            aria-pressed={readingSize === "comfortable"}
            onClick={() => setReadingSize("comfortable")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              readingSize === "comfortable"
                ? "bg-white text-obsidian shadow-[0_2px_8px_rgba(15,23,42,0.1)]"
                : "text-slate-500 hover:text-obsidian"
            }`}
          >
            舒适大字 17px
          </button>
        </div>
      </div>

      <div
        className="prose-datouge mt-6"
        style={{ fontSize: `${fontSize}px`, lineHeight: 1.85 }}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {hasFaqs && (
        <section className="mt-12" aria-labelledby={`${faqPrefix}-faq-title`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cobalt">
                FAQ
              </div>
              <h2
                id={`${faqPrefix}-faq-title`}
                className="mt-2 text-xl font-bold tracking-tight text-obsidian"
              >
                常见问题解答
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">点击问题展开答案</span>
          </div>

          <div className="mt-5 space-y-3">
            {faqs.map((faq, index) => {
              const open = openIndex === index;
              const panelId = `${faqPrefix}-faq-panel-${index}`;
              return (
                <div key={index} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-velvet shadow-sm">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(open ? null : index)}
                    className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="flex min-w-0 gap-3">
                      <span className="mt-1 font-mono text-[10px] font-semibold text-cobalt tabular-nums">
                        Q{String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-sm font-semibold leading-6 text-obsidian">
                        {faq.q}
                      </span>
                    </span>
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        open ? "rotate-180 text-cobalt" : ""
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                  </button>
                  <div
                    id={panelId}
                    aria-hidden={!open}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p
                        className="px-5 pb-5 pl-[3.75rem] leading-[1.85] text-slate-600"
                        style={{ fontSize: `${Math.max(13, fontSize - 1)}px` }}
                      >
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
