"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackEvent, trackPageView } from "@/lib/analytics";

const BAIDU_ANALYTICS_ID =
  process.env.NEXT_PUBLIC_BAIDU_ANALYTICS_ID ||
  "ae7dffe39b92422c8d578251de679a44";
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-KQGXD99M";
const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-HDR7XB9WQC";
const EXCLUDED_ANALYTICS_PATHS = [
  "/admin",
  "/verify-email",
  "/reset-password",
  "/forgot-password",
];

function isAnalyticsExcluded(pathname: string | null | undefined) {
  if (!pathname) return false;
  return EXCLUDED_ANALYTICS_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function requestUrl(input: string | URL | Request) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

export default function SiteAnalytics() {
  const pathname = usePathname();
  const lastPathRef = useRef<string | null>(null);

  useEffect(() => {
    const previous = lastPathRef.current;
    lastPathRef.current = pathname;
    if (!previous || previous === pathname) return;
    if (isAnalyticsExcluded(pathname)) return;
    trackPageView(pathname || "/");
  }, [pathname]);

  useEffect(() => {
    const originalFetch = window.fetch;

    // Track diagnosis requests without coupling analytics to the tool UI.
    const wrappedFetch: typeof fetch = async (input, init) => {
      const url = requestUrl(input as string | URL | Request);
      const method = (
        init?.method ||
        (input instanceof Request ? input.method : "GET")
      ).toUpperCase();
      const match = url.match(/\/api\/diagnose\/(ip|ig)(?:$|[?#])/);
      const mode = match?.[1] === "ip" ? "ip" : match?.[1] === "ig" ? "ig" : null;
      const startedAt = mode && method === "POST" ? performance.now() : 0;

      if (mode && method === "POST") {
        trackEvent("diagnosis_start", {
          category: "diagnosis",
          label: mode,
          mode,
        });
      }

      const response = await originalFetch(input, init);

      if (mode && method === "POST" && response.ok) {
        trackEvent("diagnosis_complete", {
          category: "diagnosis",
          label: mode,
          mode,
          duration_ms: Math.round(performance.now() - startedAt),
        });
      }

      return response;
    };

    window.fetch = wrappedFetch;
    return () => {
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
    };
  }, []);

  if (
    isAnalyticsExcluded(pathname) ||
    (!GTM_ID && !BAIDU_ANALYTICS_ID && !GA_MEASUREMENT_ID)
  ) {
    return null;
  }

  const gtmScript = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(
    GTM_ID
  )});`;
  const baiduScript = `var _hmt = _hmt || [];(function(){var hm=document.createElement("script");hm.src="https://hm.baidu.com/hm.js?${BAIDU_ANALYTICS_ID}";var s=document.getElementsByTagName("script")[0];s.parentNode.insertBefore(hm,s);})();`;
  const gaInitScript = `window.dataLayer = window.dataLayer || []; window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', ${JSON.stringify(
    GA_MEASUREMENT_ID
  )});`;

  return (
    <>
      {GA_MEASUREMENT_ID && (
        <>
          <Script
            id="ga4-loader"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          />
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{ __html: gaInitScript }}
          />
        </>
      )}
      {GTM_ID && (
        <>
          <Script
            id="gtm-loader"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{ __html: gtmScript }}
          />
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              title="Google Tag Manager"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        </>
      )}
      {BAIDU_ANALYTICS_ID && (
        <Script
          id="baidu-tongji"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: baiduScript }}
        />
      )}
    </>
  );
}
