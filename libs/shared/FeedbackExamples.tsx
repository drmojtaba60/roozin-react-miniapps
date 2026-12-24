import { useRef, useState } from "react";
import {
  Bell,
  Check,
  HelpCircle,
  Layers,
  LayoutGrid,
  List,
  Tag as TagIcon,
} from "lucide-react";
import * as U from "./ui";
const nodes = [
  {
    id: "root",
    label: "روزین",
    children: [
      {
        id: "apps",
        label: "مینی‌اپ‌ها",
        children: [
          { id: "tasks", label: "کارها" },
          { id: "notes", label: "یادداشت‌ها" },
        ],
      },
      { id: "shared", label: "کتابخانهٔ مشترک", icon: <Layers /> },
    ],
  },
];
const sides = [
  { value: "right", label: "راست" },
  { value: "left", label: "چپ" },
  { value: "top", label: "بالا" },
  { value: "bottom", label: "پایین" },
] as const;
const tags = ["طراحی", "توسعه", "آزمایش"];
export function FeedbackExamples() {
  const [tour, guide] = useState(false),
    [selected, select] = useState("tasks"),
    [visible, set] = useState(tags),
    [progress, change] = useState(65),
    [view, switchView] = useState("list");
  const [layer, open] = useState<"drawer" | "modal">(),
    [side, place] = useState<(typeof sides)[number]["value"]>("right");
  const tree = useRef<HTMLDivElement>(null),
    feedback = useRef<HTMLDivElement>(null),
    stats = useRef<HTMLDivElement>(null);
  const steps = [
    {
      title: "ساختار پروژه",
      description: "شاخه‌ها را باز کنید و یک بخش را انتخاب کنید.",
      target: () => tree.current,
    },
    {
      title: "بازخورد سریع",
      description: "نتیجهٔ عملیات را با پیام کوتاه یا اعلان نمایش دهید.",
      target: () => feedback.current,
    },
    {
      title: "وضعیت عملیات",
      description: "برای بررسی پیشرفت، مقدار نوار را تغییر دهید.",
      target: () => stats.current,
    },
  ];
  function notify() {
    U.Notification({
      title: "گزارش آماده است",
      description: "نسخهٔ نمونه برای بررسی آماده است.",
      type: "success",
      action: { label: "مشاهده", onClick: () => open("modal") },
    });
  }
  return (
    <U.Card>
      <div className="ru-heading">
        <h2>تعامل و بازخورد</h2>
        <U.Button startIcon={<HelpCircle />} onClick={() => guide(true)}>
          شروع راهنما
        </U.Button>
      </div>
      {tour && (
        <U.Tour
          steps={steps}
          onClose={() => guide(false)}
          onFinish={() => U.Message("راهنما به پایان رسید", "success")}
        />
      )}
      <div className="rx-grid">
        <div className="rx-example" ref={tree}>
          <h3>درخت و برچسب‌ها</h3>
          <U.Tree
            nodes={nodes}
            label="ساختار پروژه"
            value={selected}
            onChange={select}
            defaultExpanded={["root", "apps"]}
          />
          <U.Stack horizontal>
            {visible.map((t, i) => (
              <U.Tag
                key={t}
                label={"حذف " + t}
                icon={<TagIcon />}
                tone={i === 0 ? "brand" : "info"}
                onRemove={() => set(visible.filter((s) => s !== t))}
              >
                {t}
              </U.Tag>
            ))}
            {visible.length > 0 && (
              <U.Popconfirm
                title="برچسب‌های نمونه پاک شوند؟"
                confirmText="پاک کردن"
                trigger={
                  <U.Button variant="link" tone="danger" size="sm">
                    پاک کردن همه
                  </U.Button>
                }
                onConfirm={() => {
                  set([]);
                  U.Message("برچسب‌ها پاک شدند");
                }}
              />
            )}
            {visible.length < tags.length && (
              <U.Button variant="outline" size="sm" onClick={() => set(tags)}>
                بازگردانی
              </U.Button>
            )}
          </U.Stack>
        </div>
        <div className="rx-example">
          <h3>پیام و پنجره</h3>
          <div ref={feedback}>
            <U.Stack horizontal>
              <U.Button
                variant="soft"
                onClick={() => U.Message("عملیات نمونه انجام شد", "success")}
              >
                پیام کوتاه
              </U.Button>
              <U.Button startIcon={<Bell />} onClick={notify}>
                نمایش اعلان
              </U.Button>
              <U.Tooltip
                trigger={
                  <U.IconButton
                    icon={<HelpCircle />}
                    label="تفاوت اعلان و پیام"
                  />
                }
              >
                اعلان دارای توضیح و دکمهٔ اقدام است.
              </U.Tooltip>
            </U.Stack>
          </div>
          <U.Divider />
          <h3>محل باز شدن پنل</h3>
          <U.Segmented
            label="جهت پنل"
            options={sides}
            value={side}
            onChange={place}
          />
          <U.Stack horizontal>
            <U.Button onClick={() => open("drawer")}>باز کردن پنل</U.Button>
            <U.Button variant="outline" onClick={() => open("modal")}>
              پنجرهٔ گزارش
            </U.Button>
          </U.Stack>
        </div>
        <div className="rx-example">
          <h3>آمار و خط زمانی</h3>
          <U.Segmented
            label="شیوهٔ نمایش"
            options={[
              { label: "فهرست", value: "list", icon: <List /> },
              { label: "آمار", value: "stats", icon: <LayoutGrid /> },
            ]}
            value={view}
            onChange={switchView}
          />
          {view === "list" ? (
            <U.Timeline
              items={[
                {
                  id: "first",
                  title: "ثبت درخواست",
                  time: "۹:۰۰",
                  tone: "success",
                },
                { id: "second", title: "بررسی مدارک", time: "۱۰:۳۰" },
                {
                  id: "third",
                  title: "تأیید نهایی",
                  tone: "warning",
                  time: "در انتظار",
                },
              ]}
            />
          ) : (
            <U.Statistic label="درخواست‌های امروز" value={1248} change={8} />
          )}
          <U.Skeleton rows={3} avatar />
        </div>
        <div className="rx-example" ref={stats}>
          <h3>پیشرفت و نتیجه</h3>
          <U.Progress
            label="ساخت گزارش"
            value={progress}
            tone={progress === 100 ? "success" : "brand"}
            showValue
          />
          <U.Slider
            label="درصد ساخت"
            value={[progress]}
            onValueChange={([v]) => change(v)}
          />
          <U.Result
            status={progress === 100 ? "success" : "info"}
            title={
              progress === 100
                ? "گزارش آماده شد"
                : "گزارش در حال آماده‌سازی است"
            }
            actions={
              <U.Button
                variant="outline"
                onClick={() => change(progress === 100 ? 0 : 100)}
              >
                {progress === 100 ? "شروع مجدد" : "تکمیل نمونه"}
              </U.Button>
            }
          />
        </div>
      </div>
      {layer === "drawer" && (
        <U.Drawer
          title="جزئیات گزارش"
          placement={side}
          close={() => open(undefined)}
          dismissible
        >
          <U.Descriptions
            items={[
              { label: "پیشرفت", value: progress.toLocaleString("fa") + "٪" },
              {
                label: "تعداد برچسب‌ها",
                value: visible.length.toLocaleString("fa"),
              },
            ]}
          />
        </U.Drawer>
      )}
      {layer === "modal" && (
        <U.Modal
          title="گزارش نمونه"
          close={() => open(undefined)}
          footer={
            <>
              <U.Button
                onClick={() => {
                  open(undefined);
                  U.Message("تأیید شد", "success");
                }}
                startIcon={<Check />}
              >
                تأیید گزارش
              </U.Button>
              <U.Button variant="ghost" onClick={() => open(undefined)}>
                انصراف
              </U.Button>
            </>
          }
        >
          <p>
            این گزارش برای نمایش رفتار پنجره است و اطلاعات شما را تغییر نمی‌دهد.
          </p>
        </U.Modal>
      )}
    </U.Card>
  );
}
