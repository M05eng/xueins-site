import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0D1117",
        cobalt: "#1E4ED8",
        velvet: "#F6F7F9",
      },
      fontFamily: {
        sans: [
          '"Inter"',
          '"Noto Sans SC"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          "system-ui",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 18px 46px -30px rgba(15, 23, 42, 0.2), 0 10px 28px -24px rgba(30, 78, 216, 0.16)",
        "card-hover":
          "0 2px 4px rgba(15, 23, 42, 0.05), 0 26px 68px -36px rgba(15, 23, 42, 0.28), 0 16px 40px -28px rgba(30, 78, 216, 0.22)",
        toast: "0 24px 70px -28px rgba(0, 0, 0, 0.55)",
      },
    },
  },
  plugins: [],
};
export default config;
