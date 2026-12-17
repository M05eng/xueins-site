"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronRight } from "lucide-react";

const PAIN_POINTS = [
  {
    id: "new-account",
    index: "01",
    title: "新号注册即 180 天停用",
    myth: "以为是邮箱或手机号没选对。",
    truth: "底层是机房共享 IP 污染 + 设备时区与属地矛盾触发 Meta 风控。",
    action: "换干净固定网络环境，坚持一机一号一节点。",
  },
  {
    id: "two-hundred-views",
    index: "02",
    title: "Reels 死死卡在 200 播放",
    myth: "以为账号被彻底限流，删视频重发。",
    truth: "没通过前 3 秒留存冷启动测试，系统未推入下一级流量池。",
    action: "删掉片头 Logo，第一帧直接上工厂实拍或产品测试。",
  },
  {
    id: "no-inquiries",
    index: "03",
    title: "有播放没询盘，泛粉居多",
    myth: "盲目追热门搞笑音乐博眼球。",
    truth: "内容与 Bio 承接断层，吸引的不是目标海外采购商。",
    action: "统一垂直品类实拍 + Bio 写清 MOQ 与私信关键词 CTA。",
  },
];

export default function PainPointQuickCheck() {
  const [activeId, setActiveId] = useState(PAIN_POINTS[0].id);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = PAIN_POINTS.find((item) => item.id === activeId) || PAIN_POINTS[0];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (index + 1) % PAIN_POINTS.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + PAIN_POINTS.length) % PAIN_POINTS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = PAIN_POINTS.length - 1;
    }

    setActiveId(PAIN_POINTS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            3 秒痛点快查
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
            做不起来，先查清问题出在哪里
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            外贸与跨境账号 90% 的卡点，都集中在以下 3 个底层环节。
          </p>
        </div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]">
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="常见痛点"
            className="flex flex-col gap-3"
          >
            {PAIN_POINTS.map((item, index) => {
              const selected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`painpoint-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls="painpoint-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveId(item.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`group flex w-full items-start justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    selected
                      ? "border-[#1F2A44] bg-[#0F172A] text-white shadow-[0_22px_50px_-28px_rgba(15,23,42,0.85)]"
                      : "border-slate-200/80 bg-[#F2F4F8] text-obsidian hover:bg-slate-100"
                  }`}
                >
                  <span>
                    <span
                      className={`block text-[10px] font-semibold tracking-[0.2em] ${
                        selected ? "text-blue-300" : "text-slate-400"
                      }`}
                    >
                      {item.index}
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold leading-6 sm:text-[15px]">
                      {item.title}
                    </span>
                  </span>
                  <span
                    className={`mt-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      selected
                        ? "translate-x-0.5 text-blue-300"
                        : "text-slate-400 group-hover:translate-x-0.5 group-hover:text-cobalt"
                    }`}
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </button>
              );
            })}
          </div>

          <div
            id="painpoint-panel"
            role="tabpanel"
            aria-labelledby={`painpoint-tab-${active.id}`}
            tabIndex={0}
            className="rounded-2xl outline-none"
          >
            <div key={active.id} className="space-y-3.5">
              <div className="rounded-[1.25rem] border border-slate-200/80 bg-[#F2F4F8] p-5 shadow-card sm:p-6">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                  常见误区
                </div>
                <p className="mt-3 text-[15px] leading-7 text-slate-600 sm:text-base">{active.myth}</p>
              </div>

              <div className="rounded-[1.25rem] border border-slate-200/80 border-l-4 border-l-cobalt bg-white p-5 shadow-card sm:p-6">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-cobalt">
                  <span className="h-1.5 w-1.5 rounded-full bg-cobalt" />
                  底层真相
                </div>
                <p className="mt-3 text-[15px] font-medium leading-7 text-obsidian sm:text-base">
                  {active.truth}
                </p>
              </div>

              <div className="rounded-[1.25rem] border border-blue-100/80 bg-blue-50/90 p-5 shadow-card sm:p-6">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-cobalt">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border border-cobalt/30 text-[10px] leading-none">
                    1
                  </span>
                  1 句话破局动作
                </div>
                <p className="mt-3 text-[15px] font-semibold leading-7 text-[#173A8A] sm:text-base">
                  {active.action}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
