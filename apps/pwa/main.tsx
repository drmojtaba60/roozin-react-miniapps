import { createRoot } from "react-dom/client";
import App from "../../libs/enterprise/features/field";
import "../../libs/enterprise/shell/base.css";
import "./theme.css";
import { lazy, Suspense } from "react";
const Account = lazy(
  () => import("../../libs/enterprise/features/profile/Profile"),
);
createRoot(document.getElementById("root")!).render(
  <App
    account={
      <Suspense fallback={<p>در حال بارگذاری…</p>}>
        <Account />
      </Suspense>
    }
  />,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/pwa/sw.js", { scope: "/pwa/" })
    .catch(() => window.dispatchEvent(new Event("offline-unavailable")));
