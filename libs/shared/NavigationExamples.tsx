import { useState } from "react";
import {
  Home,
  Folder,
  FileCheck,
  UserRound,
  Search,
  Download,
  Check,
} from "lucide-react";
import * as UI from "./ui";
const options = [
  "تهران",
  "شیراز",
  "اصفهان",
  "مشهد",
  "تبریز",
  "کرمان",
  "رشت",
  "یزد",
].map((label) => ({ label, value: label }));
const steps = [
  { title: "مشخصات", icon: <UserRound /> },
  { title: "مدارک", icon: <Folder /> },
  { title: "تأیید", icon: <FileCheck /> },
];
const statuses = [
  { label: "انتظار", value: "wait" },
  { label: "در جریان", value: "process" },
  { label: "موفق", value: "finish" },
  { label: "خطا", value: "error" },
] as const;
// منبع نمونه فقط رکوردهای صفحهٔ درخواست‌شده را تولید می‌کند.
const load: UI.LoadPage<{ id: number; label: string }> = async ({
  page,
  pageSize,
}) => {
  const start = (page - 1) * pageSize,
    total = 38;
  return {
    total,
    items: Array.from(
      { length: Math.min(pageSize, total - start) },
      (_, k) => ({
        id: start + k + 1,
        label: "گزارش شمارهٔ " + (start + k + 1).toLocaleString("fa"),
      }),
    ),
  };
};
export function NavigationExamples() {
  const [step, move] = useState(1),
    [status, change] = useState<UI.StepStatus>("process");
  const [city, pick] = useState<string | null>("تهران"),
    [cities, choose] = useState<string[]>(["یزد", "رشت"]),
    [filter, search] = useState<string | null>(null);
  const [level, go] = useState(2),
    [size, resize] = useState<UI.Size>("md");
  const path = ["خانه", "پروژه‌ها", "طراحی روزین"];
  return (
    <>
      <UI.Card>
        <h2>مسیر صفحه</h2>
        <UI.Breadcrumb
          items={path.slice(0, level + 1).map((label, i) => ({
            label,
            icon: i === 0 ? <Home /> : undefined,
            onSelect: () => go(i),
          }))}
        />
        <div className="rz-folder">
          <Folder />
          {path[level]}
          <UI.Button
            variant="link"
            onClick={() => go(level === 2 ? 0 : level + 1)}
          >
            {level === 2 ? "بازگشت به خانه" : "ورود به " + path[level + 1]}
          </UI.Button>
        </div>
      </UI.Card>
      <UI.Card>
        <h2>فهرست‌های انتخابی</h2>
        <div className="grid gap-5 md:grid-cols-3">
          <UI.DropdownList
            label="انتخاب تکی"
            options={options}
            value={city}
            onChange={pick}
          />
          <UI.DropdownList
            label="انتخاب چندگانه"
            multiple
            searchable
            options={options}
            value={cities}
            onChange={choose}
          />
          <UI.DropdownList
            label="انتخاب با جست‌وجو"
            searchable
            options={options}
            value={filter}
            onChange={search}
          />
        </div>
      </UI.Card>
      <UI.Card>
        <h2>مراحل انجام کار</h2>
        <UI.Stack>
          <UI.Segmented
            label="وضعیت مرحله"
            options={statuses}
            value={status}
            onChange={change}
          />
          <UI.Steps
            current={step}
            onChange={move}
            status={status}
            items={steps}
          />
          <UI.Alert
            tone={
              status === "error"
                ? "danger"
                : status === "finish"
                  ? "success"
                  : "info"
            }
          >
            {steps[step].title} ·{" "}
            {statuses.find((s) => s.value === status)?.label}
          </UI.Alert>
          <UI.Stack horizontal>
            <UI.Button
              variant="outline"
              disabled={!step}
              onClick={() => move(step - 1)}
            >
              مرحلهٔ قبل
            </UI.Button>
            <UI.Button disabled={step === 2} onClick={() => move(step + 1)}>
              مرحلهٔ بعد
            </UI.Button>
          </UI.Stack>
        </UI.Stack>
      </UI.Card>
      <UI.Card>
        <h2>صفحه‌بندی با دریافت جداگانه</h2>
        <UI.PagedList loadPage={load} pageSize={4}>
          {(items) => (
            <ul aria-live="polite">
              {items.map((row) => (
                <li className="rz-report" key={row.id}>
                  <FileCheck />
                  {row.label}
                  <UI.Badge tone="success">آماده</UI.Badge>
                </li>
              ))}
            </ul>
          )}
        </UI.PagedList>
      </UI.Card>
      <UI.Card>
        <h2>اندازه، شکل و جای آیکون</h2>
        <UI.Stack>
          <UI.Segmented
            label="اندازهٔ نمونه‌ها"
            value={size}
            onChange={resize}
            options={[
              { value: "sm", label: "کوچک" },
              { value: "md", label: "متوسط" },
              { value: "lg", label: "بزرگ" },
            ]}
          />
          <UI.Stack horizontal>
            {(["solid", "outline", "dashed", "link"] as const).map((v, i) => (
              <UI.Button
                size={size}
                key={v}
                variant={v}
                icon={<Search />}
                iconPosition={i % 2 ? "end" : "start"}
                onClick={() => UI.toast("نمونهٔ جست‌وجو")}
              >
                جست‌وجو
              </UI.Button>
            ))}
          </UI.Stack>
          <UI.Stack horizontal>
            {(["circle", "square", "round", "default"] as const).map(
              (shape, i) => (
                <UI.Button
                  size={size}
                  shape={shape}
                  key={shape}
                  aria-label={"دانلود نمونه " + i}
                  icon={<Download />}
                  onClick={() => UI.toast("نمونهٔ دکمهٔ دانلود")}
                >
                  {i > 1 ? "دانلود" : null}
                </UI.Button>
              ),
            )}
            <UI.Button loading size={size} icon={<Check />}>
              در حال ثبت
            </UI.Button>
          </UI.Stack>
        </UI.Stack>
      </UI.Card>
    </>
  );
}
