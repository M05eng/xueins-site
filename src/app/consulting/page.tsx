"use client";

import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import { CONTACT_EMAIL } from "@/lib/seo";
import { trackEvent } from "@/lib/analytics";

type FieldKey = "name" | "contact" | "details";
type FieldErrors = Partial<Record<FieldKey, string>>;
type TouchedFields = Record<FieldKey, boolean>;

const FIELD_IDS: Record<FieldKey, string> = {
  name: "consulting-name",
  contact: "consulting-contact",
  details: "consulting-details",
};

const FIELD_LABELS: Record<FieldKey, string> = {
  name: "称呼或公司名",
  contact: "联系邮箱或微信号",
  details: "当前账号情况与核心诉求",
};

function validateField(field: FieldKey, rawValue: string) {
  const value = rawValue.trim();
  if (field === "name") {
    return value.length >= 2 ? "" : "请填写至少 2 个字符的称呼或公司名";
  }
  if (field === "contact") {
    if (!value) return "请填写用于接收回复的邮箱或微信号";
    if (value.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return "邮箱格式不正确，请检查后再提交";
    }
    if (!value.includes("@") && value.length < 3) {
      return "请填写有效的微信号";
    }
    return "";
  }
  return value.length >= 10 ? "" : "请至少用 10 个字描述当前账号情况与核心诉求";
}

export default function ConsultingPage() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [subject, setSubject] = useState("企业外贸 IG 自然流定制咨询");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({
    name: false,
    contact: false,
    details: false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const { showToast } = useToast();

  const inputClass = (invalid: boolean) =>
    `mt-1.5 w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-obsidian outline-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] placeholder:text-slate-400 ${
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors = {
      name: validateField("name", name),
      contact: validateField("contact", contact),
      details: validateField("details", details),
    };
    setTouched({ name: true, contact: true, details: true });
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
        body: JSON.stringify({ type: "consulting", name, contact, subject, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");
      if (data.delivered !== true) {
        throw new Error("邮件发送未成功，请稍后重试或直接邮件联系");
      }
      setStatus("ok");
      setMsg(`工单已直达 ${CONTACT_EMAIL}，大头哥团队将在 24 小时内通过邮件与您联系。`);
      setName("");
      setContact("");
      setDetails("");
      setTouched({ name: false, contact: false, details: false });
      setErrors({});
      showToast("咨询工单已提交", "success");
      trackEvent("consulting_submit", {
        category: "conversion",
        label: "consulting",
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
    <div className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cobalt">
            <span className="h-px w-6 bg-cobalt/50" />
            Private Consulting
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-obsidian">深度咨询</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            全站无二维码。提交下方工单将直接发送至{" "}
            <span className="font-mono text-obsidian">{CONTACT_EMAIL}</span>。
          </p>
        </div>

        <form
          noValidate
          onSubmit={submit}
          className="mt-8 space-y-5 rounded-2xl border border-slate-200/80 bg-velvet p-6 shadow-card sm:p-8"
        >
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
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${FIELD_IDS.name}-error` : undefined}
                autoComplete="name"
                className={inputClass(Boolean(errors.name))}
                placeholder="例如：张先生 · 深圳某机械厂"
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
                aria-invalid={Boolean(errors.contact)}
                aria-describedby={errors.contact ? `${FIELD_IDS.contact}-error` : undefined}
                className={inputClass(Boolean(errors.contact))}
                placeholder="用于接收回复的邮箱或微信"
              />
              {fieldError("contact")}
            </div>
          </div>

          <div>
            <label htmlFor="consulting-subject" className="block text-xs font-semibold text-obsidian">
              咨询方向
            </label>
            <select
              id="consulting-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={inputClass(false)}
            >
              <option>企业外贸 IG 自然流定制咨询</option>
              <option>一对一陪跑营（¥5,676）咨询</option>
              <option>系统课程（¥498 / ¥3,288）咨询</option>
              <option>其他商务合作</option>
            </select>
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
              className={`${inputClass(Boolean(errors.details))} py-3`}
              placeholder="请简述您的主营产品、目前是否已有 IG 账号、遇到的核心卡点..."
            />
            {fieldError("details")}
          </div>

          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-xl bg-cobalt py-3 text-sm font-semibold text-white shadow-[0_16px_38px_-22px_rgba(30,78,216,0.95)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {status === "loading" ? "正在发送工单..." : "提交咨询工单"}
          </button>

          {msg && (
            <p role={status === "err" ? "alert" : "status"} className={`text-xs ${status === "ok" ? "text-emerald-700" : "text-rose-600"}`}>
              {msg}
            </p>
          )}
        </form>

        <div className="mt-8 flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-5 py-4 text-xs text-slate-600 shadow-card">
          <span>需要 Facebook / Instagram 账号停用、被盗或 BM 受限专项申诉支持？</span>
          <Link
            href="/support/appeal"
            className="font-semibold text-cobalt transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-blue-700"
          >
            进入专项申诉通道 →
          </Link>
        </div>
      </div>
    </div>
  );
}
