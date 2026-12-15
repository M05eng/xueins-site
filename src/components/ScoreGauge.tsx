"use client";

import { useEffect, useId, useState } from "react";

interface ScoreGaugeProps {
  score: number;
  dark?: boolean;
  size?: number;
  ariaLabel?: string;
}

function getTone(score: number) {
  if (score >= 80) {
    return { from: "#60A5FA", to: "#1E4ED8", glow: "rgba(59, 130, 246, 0.38)" };
  }
  if (score >= 55) {
    return { from: "#FBBF24", to: "#D97706", glow: "rgba(245, 158, 11, 0.32)" };
  }
  return { from: "#FB7185", to: "#E11D48", glow: "rgba(244, 63, 94, 0.32)" };
}

export default function ScoreGauge({ score, dark = false, size = 104, ariaLabel }: ScoreGaugeProps) {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0;
  const [animatedScore, setAnimatedScore] = useState(0);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradientId = `score-gauge-${uid}`;
  const tone = getTone(safeScore);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const displayScore = Math.round(animatedScore);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setAnimatedScore(safeScore);
      return;
    }

    let frame = 0;
    const startedAt = performance.now();
    const duration = 900;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setAnimatedScore(safeScore * eased);
      if (elapsed < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        setAnimatedScore(safeScore);
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [safeScore]);

  return (
    <div
      role="img"
      aria-label={`${ariaLabel || "综合评分"}: ${safeScore} / 100`}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={tone.from} />
            <stop offset="100%" stopColor={tone.to} />
          </linearGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={dark ? "rgba(148, 163, 184, 0.16)" : "rgba(15, 23, 42, 0.08)"}
          strokeWidth="8"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - animatedScore / 100)}
          style={{ filter: `drop-shadow(0 0 5px ${tone.glow})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-semibold leading-none tracking-[-0.05em] tabular-nums"
          style={{ color: dark ? "#F8FAFC" : "#0D1117", fontSize: Math.max(22, size * 0.28) }}
        >
          {displayScore}
        </span>
        <span
          className="mt-0.5 text-[10px] font-medium tracking-[0.12em]"
          style={{ color: dark ? "rgba(148, 163, 184, 0.78)" : "rgba(71, 85, 105, 0.72)" }}
        >
          / 100
        </span>
      </div>
    </div>
  );
}
