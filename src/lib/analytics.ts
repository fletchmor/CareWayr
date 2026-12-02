// Google Analytics is opt-in and env-driven so a fork or preview deploy never
// silently reports its own visitors into this project's GA property. Set
// VITE_GA_MEASUREMENT_ID to enable it; leave it unset to run with no
// analytics at all.
export function initAnalytics() {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (!measurementId) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  }
  gtag('js', new Date());
  gtag('config', measurementId);
}

declare global {
  interface Window {
    dataLayer: unknown[];
  }
}
