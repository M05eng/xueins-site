"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import { CONTACT_EMAIL } from "@/lib/seo";
import { trackEvent } from "@/lib/analytics";

const ISSUES = [
  "Instagram 180 天暂停申诉",
  "Instagram 账号永久停用评估",
  "账号被盗 / 邮箱手机号被改找回",
  "2FA 双重验证密钥丢失",
  "Facebook 主页 / 广告账号 / BM 受限",
  "品牌侵权 / 假冒账号投诉处理",
];

type FieldKey = "name" | "contact" | "issue" | "details";
type FieldErrors = Partial<Record<FieldKey, string>>;
type TouchedFields = Record<FieldKey, boolean>;

const FIELD_IDS: Record<FieldKey, string> = {
  name: "appeal-name",
  contact: "appeal-contact",
  issue: "appeal-issue",
  details: "appeal-details",
};

const FIELD_LABELS: Record<FieldKey, string> = {
  name: "您的称呼或企业名称",
  contact: "联系邮箱",
  issue: "异常类型",
  details: "账号异常情况",
};

function validateField(field: FieldKey, rawValue: string) {
  const value = rawValue.trim();
  if (field === "name") {
    return value.length >= 2 ? "" : "请填写至少 2 个字符的称呼或企业名称";
  }
  if (field === "contact") {
    if (!value) return "请填写联系邮箱";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "邮箱格式不正确，请检查后再提交";
  }
  if (field === "issue") {
    return value.length >= 2 ? "" : "请选择或填写账号异常类型";
  }
  return value.length >= 10 ? "" : "请至少用 10 个字描述账号异常情况（请勿填写密码）";
}

export default function AppealSupportPage() {
  const [issue, setIssue] = useState(ISSUES[0]);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({
    name: false,
    contact: false,
    issue: false,
    details: false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const { showToast } = useToast();

  const inputClass = (invalid: boolean) =>
    `w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-obsidian outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 ${
      invalid ? "border-rose-300 focus:border-rose-400" : "border-slate-300 focus:border-cobalt"
    }`;

  const updateField = (field: FieldKey, value: string, setter: (value: string) => void) => {
    setter(value);
    if (status !== "loading") {
      setStatus("idle");
      setMsg("");
    }
    if (touched[field]) {
      setErrors((previous) => ({ ...previous, [field]: validateField(field, value) }));
    }
  };

  const touchField = (field: FieldKey, value: string) => {
    setTouched((previous) => ({ ...previous, [field]: true }));
    setErrors((previous) => ({ ...previous, [field]: validateField(field, value) }));
  };

  const selectIssue = (value: string) => {
    updateField("issue", value, setIssue);
    if (touched.issue) {
      setErrors((previous) => ({ ...previous, issue: validateField("issue", value) }));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors = {
      name: validateField("name", name),
      contact: validateField("contact", contact),
      issue: validateField("issue", issue),
      details: validateField("details", details),
    };
    setTouched({ name: true, contact: true, issue: true, details: true });
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      showToast("请检查表单中的提示后再提交", "error");
      return;
    }

    setStatus("loading");
    setMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "appeal", name, contact, subject: issue, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");
      if (data.delivered !== true) {
        throw new Error("邮件发送未成功，请稍后重试");
      }
      setStatus("ok");
      setMsg(`专项申诉评估申请已发送至 ${CONTACT_EMAIL}，我们将尽快评估并邮件回复。`);
      setName("");
      setContact("");
      setDetails("");
      setTouched({ name: false, contact: false, issue: false, details: false });
      showToast("申诉评估申请已提交", "success");
      trackEvent("appeal_submit", {
        category: "conversion",
        label: "appeal",
      });
    } catch (err: unknown) {
      setStatus("err");
      const message = err instanceof Error ? err.message : "提交失败";
      setMsg(message);
      showToast(message, "error");
    } finally {
      setStatus((current) => (current === "loading" ? "idle" : current));
    }
  };

  const fieldError = (field: FieldKey) =>
    errors[field] ? (
      <p id={`${FIELD_IDS[field]}-error`} className="mt-1.5 text-[11px] leading-5 text-rose-600">
        {errors[field]}
      </p>
    ) : null;

  return (
    <div className="bg-velvet py-16 sm:py-20">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
        <div className="rounded-2xl border border-[#B45309]/20 bg-[#B45309]/[0.04] px-4 py-3 text-xs leading-6 text-slate-700">
          独立第三方声明：大头哥讲ins 为独立运营咨询方，非 Meta 官方机构。我们严守安全底线，
          <strong className="font-semibold text-[#B45309]">
            绝不索要您的账号密码、短信验证码或浏览器 Cookie
          </strong>
          。
        </div>

        <div>
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Account Recovery
          </span>
          <h1 className="mt-4 text-3xl font-bold text-obsidian">账号异常申诉与救援支持</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            针对外贸与跨境企业核心账号遇到的 180 天暂停、停用、被盗及 BM 受限问题，提供合规排查与申诉方案评估。
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ISSUES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => selectIssue(item)}
              aria-pressed={issue === item}
              className={`rounded-xl border p-4 text-left text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                issue === item
                  ? "border-cobalt bg-white text-cobalt shadow-[0_14px_30px_-22px_rgba(30,78,216,0.9)]"
                  : "border-slate-200/80 bg-white text-obsidian hover:border-slate-300 hover:shadow-sm"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <form
          noValidate
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8"
        >
          <div className="text-sm font-bold text-obsidian">
            提交异常检查申请表（直达 <span className="font-mono">{CONTACT_EMAIL}</span>）
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={FIELD_IDS.name} className="block text-xs font-semibold text-obsidian">
                {FIELD_LABELS.name} *
              </label>
              <input
                id={FIELD_IDS.name}
                value={name}
                onChange={(e) => updateField("name", e.target.value, setName)}
                onBlur={() => touchField("name", name)}
                placeholder="您的称呼 / 企业名称 *"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${FIELD_IDS.name}-error` : undefined}
                className={`mt-1.5 ${inputClass(Boolean(errors.name))}`}
              />
              {fieldError("name")}
            </div>
            <div>
              <label htmlFor={FIELD_IDS.contact} className="block text-xs font-semibold text-obsidian">
                {FIELD_LABELS.contact} *
              </label>
              <input
                id={FIELD_IDS.contact}
                value={contact}
                onChange={(e) => updateField("contact", e.target.value, setContact)}
                onBlur={() => touchField("contact", contact)}
                placeholder="联系邮箱 *"
                autoComplete="email"
                aria-invalid={Boolean(errors.contact)}
                aria-describedby={errors.contact ? `${FIELD_IDS.contact}-error` : undefined}
                className={`mt-1.5 ${inputClass(Boolean(errors.contact))}`}
              />
              {fieldError("contact")}
            </div>
          </div>
          <div>
            <label htmlFor={FIELD_IDS.issue} className="block text-xs font-semibold text-obsidian">
              {FIELD_LABELS.issue} *
            </label>
            <input
              id={FIELD_IDS.issue}
              value={issue}
              onChange={(e) => updateField("issue", e.target.value, setIssue)}
              onBlur={() => touchField("issue", issue)}
              aria-invalid={Boolean(errors.issue)}
              aria-describedby={errors.issue ? `${FIELD_IDS.issue}-error` : undefined}
              className={`mt-1.5 font-medium ${inputClass(Boolean(errors.issue))}`}
            />
            {fieldError("issue")}
          </div>
          <div>
            <label htmlFor={FIELD_IDS.details} className="block text-xs font-semibold text-obsidian">
              {FIELD_LABELS.details} *
            </label>
            <textarea
              id={FIELD_IDS.details}
              rows={5}
              value={details}
              onChange={(e) => updateField("details", e.target.value, setDetails)}
              onBlur={() => touchField("details", details)}
              aria-invalid={Boolean(errors.details)}
              aria-describedby={errors.details ? `${FIELD_IDS.details}-error` : undefined}
              placeholder="请描述账号句柄、异常发生时间、系统提示截图文字及您已尝试过的申诉步骤（请勿填写密码）..."
              className={`mt-1.5 py-3 ${inputClass(Boolean(errors.details))}`}
            />
            {fieldError("details")}
          </div>
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-xl bg-cobalt py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-22px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {status === "loading" ? "正在提交..." : "提交专项评估申请"}
          </button>
          {msg && (
            <p role={status === "err" ? "alert" : "status"} className={`text-xs ${status === "ok" ? "text-emerald-700" : "text-rose-600"}`}>
              {msg}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
