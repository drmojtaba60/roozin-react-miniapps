import { createRoot } from "react-dom/client";
import App from "../../libs/enterprise/features/operations";
import "../../libs/enterprise/shell/base.css";
import "./theme.css";
import { lazy, Suspense } from "react";
const Account = lazy(
  () => import("../../libs/enterprise/features/profile/Directory"),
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
