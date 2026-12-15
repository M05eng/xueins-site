"use client";

import Link from "next/link";
import { useState } from "react";

const COURSES = [
  {
    id: "starter",
    stage: "刚起步 / 先查问题",
    tag: "入门排坑 · 5 节核心课",
    title: "Instagram 自然流避坑与起号自检课",
    price: "¥498",
    desc: "只给判断框架，不画饼。帮你快速理清网络环境、账号风控红线与 200 播放底层逻辑。",
    highlights: ["5 节高密度实战录播", "网络环境与设备自检清单", "新号前 7 天防封养号标准"],
  },
  {
    id: "system",
    stage: "系统起号 / 稳定出询盘",
    tag: "系统实战 · 15 节完整课",
    title: "外贸与跨境 Instagram 自然流系统课",
    price: "¥3,288",
    desc: "从账号定位、Bio 重构、Reels 爆款脚本到私信承接报价，跑通完整自然流获客流程。",
    highlights: ["15 节体系化实战课程", "B2B/工厂/跨境 Reels 脚本模板", "主页转化与英文询盘话术库"],
  },
  {
    id: "mentorship",
    stage: "老板/团队 · 亲自跑通",
    tag: "深度陪跑 · 17 节 + 8 阶段",
    title: "大头哥一对一实战陪跑营",
    price: "¥5,676",
    desc: "针对想把 Instagram 真正跑成稳定获客渠道的外贸工厂与品牌团队，手把手诊断复盘。",
    highlights: ["17 节完整体系课 + 8 阶段落地陪跑", "账号与视频逐条诊断复盘", "专属团队 SOP 与长期答疑"],
  },
];

export default function CoursesPage() {
  const [selectedStage, setSelectedStage] = useState<string>("all");

  return (
    <div className="bg-velvet py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-obsidian">系统课程体系</h1>
          <p className="mt-2 text-sm text-slate-600">
            按自身所处阶段匹配对应方案，克制实用，无多余推销。
          </p>
        </div>

        {/* 3-Second Stage Matcher */}
        <div className="mt-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedStage("all")}
            className={`rounded-lg px-4 py-2 text-xs font-medium ${
              selectedStage === "all" ? "bg-obsidian text-white" : "bg-white text-slate-700 border border-slate-200"
            }`}
          >
            全部阶段
          </button>
          {COURSES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedStage(c.id)}
              className={`rounded-lg px-4 py-2 text-xs font-medium ${
                selectedStage === c.id ? "bg-cobalt text-white" : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              {c.stage}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {COURSES.map((c) => {
            const active = selectedStage === "all" || selectedStage === c.id;
            return (
              <div
                key={c.id}
                className={`flex flex-col rounded-2xl border bg-white p-7 transition ${
                  selectedStage === c.id
                    ? "border-cobalt ring-2 ring-cobalt/15"
                    : active
                    ? "border-slate-200"
                    : "border-slate-200 opacity-75"
                }`}
              >
                <div className="text-xs font-semibold text-cobalt">{c.tag}</div>
                <h2 className="mt-2 text-lg font-bold text-obsidian">{c.title}</h2>
                <div className="mt-4 text-3xl font-bold tabular-nums text-obsidian">{c.price}</div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">{c.desc}</p>
                <ul className="mt-5 flex-1 space-y-2 text-xs text-slate-700">
                  {c.highlights.map((h) => (
                    <li key={h}>• {h}</li>
                  ))}
                </ul>
                <Link
                  href="/consulting"
                  className="mt-6 block rounded-xl bg-obsidian py-2.5 text-center text-xs font-semibold text-white transition hover:bg-cobalt"
                >
                  咨询报名与详细课纲
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
