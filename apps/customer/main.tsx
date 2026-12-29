import { createRoot } from "react-dom/client";
import App from "../../libs/enterprise/features/catalog";
import "../../libs/enterprise/shell/base.css";
import "./theme.css";
import { lazy, Suspense } from "react";
const Account = lazy(
  () => import("../../libs/enterprise/features/profile/Profile"),
);
const Chat = lazy(() => import("../../libs/enterprise/features/support/ModelChat"));
const Support = lazy(() => import("../../libs/enterprise/features/support"));
const Files = lazy(() => import("../../libs/enterprise/features/files"));
const Team = lazy(() => import("../../libs/enterprise/features/team"));
const Appointments = lazy(
  () => import("../../libs/enterprise/features/appointments"),
);
createRoot(document.getElementById("root")!).render(
  <App
    chat={
      <Suspense fallback={<p>دریافت دستیار…</p>}>
        <Chat panel="customer" />
      </Suspense>
    }
    support={
      <Suspense fallback={<p>دریافت پشتیبانی…</p>}>
        <Support admin={false} />
      </Suspense>
    }
    files={
      <Suspense fallback={<p>دریافت فایل‌ها…</p>}>
        <Files scope="customer" />
      </Suspense>
    }
    team={
      <Suspense fallback={<p>دریافت پروژه‌ها…</p>}>
        <Team scope="customer" mobile={false} />
      </Suspense>
    }
    appointments={(personal: boolean) => (
      <Suspense fallback={<p>دریافت تقویم…</p>}>
        <Appointments
          key={String(personal)}
          scope="customer"
          personal={personal}
        />
      </Suspense>
    )}
    account={
      <Suspense fallback={<p>در حال بارگذاری…</p>}>
        <Account />
      </Suspense>
    }
  />,
);
