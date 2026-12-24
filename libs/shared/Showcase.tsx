import { useState } from "react";
import {
  Clock3,
  Layers3,
  SlidersHorizontal,
  Sparkles,
  Send,
} from "lucide-react";
import {
  Button,
  Segmented,
  Switch,
  Statistic,
  Timeline,
  AvatarGroup,
  CircularProgress,
  Descriptions,
  Badge,
  toast,
  type Tone,
  type Size,
  type ButtonProps,
} from "./ui";
const variants = [
  { label: "توپر", value: "solid" },
  { label: "حاشیه‌دار", value: "outline" },
  { label: "ملایم", value: "soft" },
  { label: "ساده", value: "ghost" },
] as const;
const sizes = [
  { label: "کوچک", value: "sm" },
  { label: "متوسط", value: "md" },
  { label: "بزرگ", value: "lg" },
] as const;
const tones = [
  ["brand", "بنفش"],
  ["info", "آبی"],
  ["success", "سبز"],
  ["warning", "کهربایی"],
  ["danger", "قرمز"],
  ["neutral", "خاکستری"],
] as const;
export function Showcase() {
  const [variant, style] =
    useState<NonNullable<ButtonProps["variant"]>>("solid");
  const [size, resize] = useState<Size>("md");
  const [tone, paint] = useState<Tone>("brand");
  const [busy, toggle] = useState(false);
  return (
    <>
      <div className="rz-intro">
        <div>
          <span>
            <Layers3 /> سیستم طراحی روزین
          </span>
          <h1>کتابخانهٔ رابط کاربری روزین</h1>
          <p>ظاهر کنترل‌ها را تغییر دهید و نتیجه را در هر دو تم ببینید.</p>
        </div>
        <div className="rz-art" aria-hidden>
          <div />
          <div />
          <div>
            <Sparkles />
          </div>
        </div>
      </div>
      <div className="rz-lab">
        <div className="rz-card">
          <h2>
            <SlidersHorizontal /> کارگاه دکمه
          </h2>
          <div className="rz-preview">
            <Button
              variant={variant}
              size={size}
              tone={tone}
              busy={busy}
              startIcon={<Send />}
              onClick={() => toast.success("ارسال آزمایشی انجام شد")}
            >
              {busy ? "در حال ارسال" : "ارسال پیام"}
            </Button>
          </div>
          <div className="rz-options">
            <span>ظاهر</span>
            <Segmented
              label="ظاهر دکمه"
              options={variants}
              value={variant}
              onChange={style}
            />
            <span>اندازه</span>
            <Segmented
              label="اندازه دکمه"
              options={sizes}
              value={size}
              onChange={resize}
            />
            <span>رنگ</span>
            <div className="rz-colors">
              {tones.map(([v, label]) => (
                <button
                  type="button"
                  key={v}
                  title={label}
                  aria-label={label}
                  aria-pressed={tone === v}
                  data-tone={v}
                  onClick={() => paint(v)}
                />
              ))}
            </div>
          </div>
          <Switch
            label="حالت بارگذاری"
            checked={busy}
            onCheckedChange={toggle}
          />
        </div>
        <div className="rz-card">
          <div className="rz-caption">
            <h2>پیشرفت پروژه</h2>
            <Badge tone="info">نمونه</Badge>
          </div>
          <Statistic
            label="کارهای تکمیل‌شده"
            value={18}
            unit="از ۲۴"
            change={12}
            extra={
              <CircularProgress value={18} max={24} label="پیشرفت پروژه" />
            }
          />
          <Descriptions
            items={[
              {
                label: "اعضای تیم",
                value: (
                  <AvatarGroup
                    people={[
                      "مریم احمدی",
                      "سارا امینی",
                      "علی رضایی",
                      "مینا پوریا",
                      "رضا آذری",
                    ].map((name) => ({ id: name, name }))}
                  />
                ),
              },
              {
                label: "وضعیت",
                value: <Badge tone="success">طبق برنامه</Badge>,
              },
            ]}
          />
          <Timeline
            items={[
              { id: "a", title: "طراحی اولیه", time: "۸ دی", tone: "success" },
              {
                id: "b",
                title: "توسعهٔ رابط کاربری",
                time: "۱۲ دی",
                tone: "success",
              },
              {
                id: "c",
                title: "آزمون و بازبینی",
                time: "امروز",
                icon: <Clock3 />,
              },
            ]}
          />
        </div>
      </div>
    </>
  );
}
