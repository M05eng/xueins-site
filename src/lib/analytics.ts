declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    _hmt?: unknown[][];
    gtag?: (...args: unknown[]) => void;
  }
}

export interface AnalyticsEventParams {
  category?: string;
  label?: string;
  value?: number;
  [key: string]: unknown;
}

export function trackEvent(name: string, params: AnalyticsEventParams = {}) {
  if (typeof window === "undefined") return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ...params, event: name });

    window._hmt = window._hmt || [];
    const label =
      params.label ?? (typeof params.mode === "string" ? params.mode : "");
    window._hmt.push([
      "_trackEvent",
      params.category || "site",
      name,
      String(label),
      params.value ?? 1,
    ]);

    if (typeof window.gtag === "function") {
      window.gtag("event", name, params);
    }
  } catch {
    // Analytics must never break the UI.
  }
}

export function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  try {
    window._hmt = window._hmt || [];
    window._hmt.push(["_trackPageview", path]);
    if (typeof window.gtag === "function") {
      window.gtag("event", "page_view", {
        page_path: path,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  } catch {
    // Analytics must never break the UI.
  }
}
