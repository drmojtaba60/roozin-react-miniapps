import { createRoot } from "react-dom/client";
import App from "../../libs/enterprise/features/field";
import "../../libs/enterprise/shell/base.css";
import "./theme.css";
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/pwa/sw.js", { scope: "/pwa/" })
    .catch(() => window.dispatchEvent(new Event("offline-unavailable")));
