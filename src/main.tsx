
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import { ComingSoon } from "./app/components/coming-soon.tsx";
  import "./styles/index.css";

  // Show "Coming Soon" on the www production domain, full app on Vercel previews
  const isComingSoon = window.location.hostname.startsWith("www.");

  createRoot(document.getElementById("root")!).render(
    isComingSoon ? <ComingSoon /> : <App />
  );
