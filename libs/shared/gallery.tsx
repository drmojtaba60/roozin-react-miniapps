import { ChartExample } from "./ChartExample";
import { MediaExample } from "./MediaExample";
import { hrefFor } from "./routes";
import { TimelineExample } from "./TimelineExample";
import { NativeModalExample } from "./NativeModalExample";
import { NavigationExamples } from "./NavigationExamples";
import { useState } from "react";
import { Plus, Settings } from "lucide-react";
import * as UI from "./ui";
// داده‌های این صفحه فقط برای نمایش رفتار مؤلفه‌ها هستند و در مخزن کاربر ذخیره نمی‌شوند.
const choices = [
  { value: "one", label: "شخصی" },
  { value: "two", label: "کاری" },
];
const rows = [
  { id: 1, title: "گزارش هفتگی", count: 12 },
  { id: 2, title: "مطالعه", count: 3 },
  { id: 3, title: "خرید", count: 5 },
];
import { Showcase } from "./Showcase";
import { SpinExample } from "./SpinExample";
import { FeedbackExamples } from "./FeedbackExamples";
import { ExtendedExamples } from "./ExtendedExamples";
export default function Gallery() {
  return (
    <UI.UIProvider>
      <GalleryContent />
    </UI.UIProvider>
  );
}

function TransferDemo() {
  const [lists, setLists] = useState([
    {
      id: "available",
      title: "در دسترس",
      items: [
        { id: "a", title: "طراحی رابط کاربری" },
        { id: "b", title: "توسعهٔ وب" },
      ],
    },
    {
      id: "chosen",
      title: "انتخاب شده",
      items: [{ id: "c", title: "آزمون نرم‌افزار" }],
    },
  ]);
  return (
    <UI.Card>
      <UI.Stack>
        <h2>انتقال بین دو فهرست</h2>
        <p>کارت را بکشید یا روی دستگیره بزنید و مقصد را انتخاب کنید.</p>
        <UI.DragDrop lists={lists} onChange={setLists} />
        <a className="text-(--accent)" href={hrefFor("karbon")}>
          مشاهدهٔ برد کاربن ←
        </a>
      </UI.Stack>
    </UI.Card>
  );
}

const landscapes = [
  {
    id: "lake",
    src: import.meta.env.BASE_URL + "carousel/lake.svg",
    alt: "کوه‌های برفی و انعکاس نارنجی خورشید روی دریاچه",
    title: "سپیده‌دم دریاچه",
    caption: "اولین پرتوهای آفتاب روی آب آرام کوهستان",
  },
  {
    id: "sand",
    src: import.meta.env.BASE_URL + "carousel/sand.svg",
    alt: "تل‌های طلایی و کاروان کوچک در افق",
    title: "سکوت کویر",
    caption: "رد باریک باد روی شن‌های گرم عصر",
  },
  {
    id: "night",
    src: import.meta.env.BASE_URL + "carousel/night.svg",
    alt: "آسمان پرستاره و جنگل کاج زیر نور ماه",
    title: "شب‌های شمال",
    caption: "پشت درختان کاج، آسمان به رنگ شفق درمی‌آید",
  },
  {
    id: "sea",
    src: import.meta.env.BASE_URL + "carousel/sea.svg",
    alt: "فانوس دریایی در ساحل صخره‌ای و آب فیروزه‌ای",
    title: "لبهٔ اقیانوس",
    caption: "فانوس سفید و صدای موج‌های ساحل",
  },
];

function CarouselDemo() {
  const [mode, setMode] = useState<"native" | "classic">("native");
  const [thumbs, setThumbs] = useState(true);
  const [loop, setLoop] = useState(true);
  const Slider = mode === "native" ? UI.NativeImageCarousel : UI.ImageCarousel;
  return (
    <UI.Stack>
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h2>گالری تصاویر</h2>
        <UI.Segmented
          label="نسخهٔ کاروسل"
          value={mode}
          onChange={setMode}
          options={[
            { value: "native", label: "نیتیو" },
            { value: "classic", label: "نسخهٔ قبلی" },
          ]}
        />
      </div>
      <Slider
        label="سفر در طبیعت"
        slides={landscapes}
        thumbnails={thumbs}
        loop={loop}
      />
      <UI.Stack horizontal>
        <UI.Button
          aria-pressed={thumbs}
          variant={thumbs ? "soft" : "outline"}
          onClick={() => setThumbs(!thumbs)}
        >
          تصاویر بندانگشتی
        </UI.Button>
        <UI.Button
          aria-pressed={loop}
          variant={loop ? "soft" : "outline"}
          onClick={() => setLoop(!loop)}
        >
          پیمایش حلقه‌ای
        </UI.Button>
      </UI.Stack>
    </UI.Stack>
  );
}

function GalleryContent() {
  const [tags, setTags] = useState<string[]>([]),
    [checked, setChecked] = useState<string[]>([]),
    [keys, setKeys] = useState<React.Key[]>([]);
  const [mode, set] = useState("one"),
    [day, pick] = useState<number>(),
    [dialog, show] = useState<"modal" | "drawer">();
  const Layer = dialog === "drawer" ? UI.Drawer : UI.Modal;
  return (
    <div className="rz-gallery max-w-6xl mx-auto">
      <UI.Stack>
        <UI.Breadcrumbs
          items={[
            { label: "روزین", href: hrefFor("dashboard") },
            { label: "کتابخانهٔ رابط کاربری" },
          ]}
        />
        <a className="text-(--accent)" href={hrefFor("comments")}>دموی نظرات چندسطحی ←</a>
        <a className="text-(--accent)" href={hrefFor("views")}>نماها · فید و استوری ←</a>
        <a className="text-(--accent)" href={hrefFor("shop")}>دموی فروشگاه آنلاین ←</a>
        <a className="text-(--accent)" href={hrefFor("doctor")}>دموی وقت دکتر ←</a>
        <a className="text-(--accent)" href={hrefFor("chat")}>دموی دستیار روزین ←</a>
        <a className="text-(--accent)" href={hrefFor("forum")}>دموی انجمن برنامه‌نویسی ←</a>
        <a className="text-(--accent)" href={hrefFor("fitness")}>دموی مدیریت ورزش ←</a>
        <a className="text-(--accent)" href={hrefFor("pomodoro")}>دموی پومودورو ←</a>
        <a className="text-(--accent)" href={hrefFor("flows")}>دموی مدیریت فرایندها ←</a>
        <a className="text-(--accent)" href={hrefFor("market")}>دموی طلا و ارز ←</a>
        <a className="text-(--accent)" href={hrefFor("builder")}>دموی داشبوردساز ←</a>
        <a className="text-(--accent)" href={hrefFor("crm")}>دموی مدیریت مشتریان ←</a>
        <a className="text-(--accent)" href={hrefFor("gantt")}>دموی گانت چارت ←</a>
        <a className="text-(--accent)" href={hrefFor("forms")}>دموی فرم‌ساز ←</a>
        <a className="text-(--accent)" href={hrefFor("whiteboard")}>دموی تخته طراحی ←</a>
        <MediaExample />
        <ChartExample />
        <NativeModalExample />
        <CarouselDemo />
        <TransferDemo />
        <TimelineExample />
        <Showcase />
        <FeedbackExamples />
        <ExtendedExamples />
        <SpinExample />
        <NavigationExamples />
        <UI.Card>
          <UI.Stack>
            <h2>دکمه و عملیات</h2>
            <UI.Stack horizontal>
              {(["solid", "outline", "soft", "ghost"] as const).map(
                (variant, i) => (
                  <UI.Button
                    key={variant}
                    variant={variant}
                    startIcon={<Plus />}
                    onClick={() => UI.toast.success("نمونه اجرا شد")}
                  >
                    {["اصلی", "حاشیه‌دار", "ملایم", "ساده"][i]}
                  </UI.Button>
                ),
              )}
              <UI.Button busy>در حال ثبت</UI.Button>
              <UI.Tooltip
                trigger={<UI.IconButton label="تنظیمات" icon={<Settings />} />}
              >
                تنظیمات
              </UI.Tooltip>
            </UI.Stack>
            <UI.Stack horizontal>
              <UI.Button onClick={() => show("modal")}>پنجره</UI.Button>
              <UI.Button variant="outline" onClick={() => show("drawer")}>
                پنل کناری
              </UI.Button>
              <UI.ConfirmDialog
                title="حذف نمونه"
                description="عملیات تأیید شود؟"
                trigger={<UI.Button tone="danger">تأیید حذف</UI.Button>}
                onConfirm={() => UI.toast("تأیید شد")}
              />
              <UI.DropdownMenu
                trigger={<UI.Button variant="soft">عملیات</UI.Button>}
                items={[
                  { label: "نمایش", onSelect: () => show("modal") },
                  { label: "غیرفعال", disabled: true, onSelect: () => {} },
                ]}
              />
              <UI.Popover
                label="راهنما"
                trigger={<UI.Button variant="ghost">راهنما</UI.Button>}
              >
                با کلید Escape پنجره بسته می‌شود.
              </UI.Popover>
            </UI.Stack>
          </UI.Stack>
        </UI.Card>
        {dialog && (
          <Layer title="نمونهٔ پنجره" close={() => show(undefined)}>
            <UI.Input label="نام" autoFocus />
          </Layer>
        )}
        <UI.Card>
          <h2>کنترل‌های فرم</h2>
          <UI.Divider />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <UI.Input label="نام" required hint="عنوان کوتاه وارد کنید." />
            <UI.Input type="email" label="ایمیل" error="نمونهٔ نمایش خطا" />
            <UI.PasswordInput label="رمز نمونه" autoComplete="new-password" />
            <UI.NumberInput label="مبلغ" min={0} suffix="تومان" />
            <UI.TimeInput label="ساعت" />
            <UI.Autocomplete label="شهر" options={["تهران", "شیراز"]} />
            <UI.Select label="دسته" options={choices} />
            <UI.Select label="چندانتخابی" multiple options={choices} />
            <UI.TagsInput label="برچسب‌ها" value={tags} onChange={setTags} />
            <UI.CheckboxGroup
              label="گزینه‌ها"
              options={choices}
              value={checked}
              onChange={setChecked}
            />
            <UI.MoneyInput label="هزینه" />
            <UI.FileDropzone
              label="انتخاب فایل از دستگاه"
              onFiles={(files) => UI.toast(files[0].name)}
            />
            <UI.FileInput label="انتخاب فایل" multiple />
            <UI.Textarea label="توضیحات" />
            <UI.Stack>
              <UI.RadioGroup
                name="category"
                label="نوع"
                value={mode}
                options={choices}
                onChange={set}
              />
              <UI.Segmented
                label="دسته‌بندی"
                options={choices}
                value={mode}
                onChange={set}
              />
              <UI.Switch label="اعلان‌ها" />
              <UI.Checkbox label="فعال" />
              <UI.Slider label="درصد" defaultValue={[40]} />
            </UI.Stack>
            <UI.JalaliDatePicker label="تاریخ" value={day} onChange={pick} />
          </div>
        </UI.Card>
        <UI.Card>
          <h2>جدول و صفحه‌بندی</h2>
          <UI.Steps current={1} items={["ورود داده", "بررسی", "تأیید"]} />
          <UI.DataTable
            selection={{
              keys,
              onChange: setKeys,
              label: (r) => "انتخاب " + r.title,
            }}
            label="نمونه"
            rows={rows}
            rowKey={(r) => r.id}
            pageSize={2}
            columns={[
              { title: "عنوان", id: "title", read: (r) => r.title },
              {
                title: "تعداد",
                id: "count",
                read: (r) => r.count,
                render: (r) => (
                  <UI.Badge tone="info">
                    {r.count.toLocaleString("fa")}
                  </UI.Badge>
                ),
              },
            ]}
          />
        </UI.Card>
        <UI.Card>
          <UI.Stack>
            <h2>بازخورد و وضعیت</h2>
            <UI.Stack horizontal>
              <UI.Avatar name="روزین نمونه" />
              {(
                [
                  "neutral",
                  "brand",
                  "success",
                  "info",
                  "warning",
                  "danger",
                ] as const
              ).map((t, i) => (
                <UI.Badge key={t} tone={t}>
                  {["عادی", "اصلی", "موفق", "اطلاع", "هشدار", "خطا"][i]}
                </UI.Badge>
              ))}
            </UI.Stack>
            <UI.Alert tone="success">عملیات با موفقیت انجام شد.</UI.Alert>
            <UI.Progress value={62} label="پیشرفت" />
            <UI.Tabs
              label="حالت داده"
              items={[
                {
                  id: "one",
                  title: "آمار",
                  content: <UI.StatCard label="کارهای امروز" value="۱۲" />,
                },
                {
                  id: "empty",
                  title: "خالی",
                  content: <UI.EmptyState title="چیزی ثبت نشده است" />,
                },
                {
                  id: "pending",
                  title: "انتظار",
                  content: (
                    <UI.Stack>
                      <UI.Spinner />
                      <UI.Skeleton />
                    </UI.Stack>
                  ),
                },
              ]}
            />
            <UI.Accordion
              items={[
                {
                  id: "help",
                  title: "روش استفاده",
                  content: "کامپوننت‌ها را از libs/shared/ui وارد کنید.",
                },
              ]}
            />
          </UI.Stack>
        </UI.Card>
      </UI.Stack>
    </div>
  );
}
