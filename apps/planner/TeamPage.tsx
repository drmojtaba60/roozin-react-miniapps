import { lazy, Suspense, useState } from "react";
import { NativeTeamRails } from "../../libs/features/team-members/NativeTeamRails";
const ClassicTeamRails = lazy(() => import("./ClassicTeamRails"));

export default function TeamPage() {
  const [native, setNative] = useState(true);
  return (
    <div className="team-page">
      <header className="flex-wrap gap-3">
        <div>
          <h1>تیم و محصولات</h1>
          <small>اطلاعات نمونه</small>
        </div>
        <div
          role="group"
          aria-label="نسخهٔ اسلایدر"
          className="flex gap-1 rounded-2xl bg-(--soft) p-1"
        >
          {[true, false].map((value) => (
            <button
              type="button"
              key={String(value)}
              aria-pressed={value === native}
              onClick={() => setNative(value)}
              className="!px-4 text-(--muted) aria-pressed:!bg-(--surface) aria-pressed:text-(--accent) aria-pressed:shadow-sm"
            >
              {value ? "نیتیو" : "نسخهٔ قبلی"}
            </button>
          ))}
        </div>
      </header>
      {native ? (
        <NativeTeamRails />
      ) : (
        <Suspense fallback={<p role="status">در حال بارگذاری…</p>}>
          <ClassicTeamRails />
        </Suspense>
      )}
    </div>
  );
}
