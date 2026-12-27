import { createRoot } from "react-dom/client";
import App from "../../libs/enterprise/features/catalog";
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
