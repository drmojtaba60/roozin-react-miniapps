import { useState } from "react";
import {
  CalendarDays,
  FolderTree,
  Images,
  List,
  SlidersHorizontal,
  User,
  Check,
  Plus,
} from "lucide-react";
import * as U from "./ui";
import { localDay } from "./dates";
const tree = [
  {
    label: "طراحی",
    value: "design",
    children: [
      { label: "رابط کاربری", value: "ui" },
      { label: "تصویرسازی", value: "art" },
    ],
  },
  {
    label: "توسعه",
    value: "dev",
    children: [
      { label: "وب", value: "web" },
      { label: "موبایل", value: "mobile" },
    ],
  },
];
const options = tree.flatMap((n) => n.children);
const logo = import.meta.env.BASE_URL + "branding/roozin-symbol.svg";
function Lists() {
  const [groups] = useState(() =>
    Array.from({ length: 100 }, (_, i) => ({
      label: "گروه " + (i + 1).toLocaleString("fa"),
      items: Array.from({ length: 100 }, (_, k) => 100 * i + k + 1),
    })),
  );
  return (
    <U.Listy
      groups={groups}
      rowKey={(i) => i}
      renderItem={(i) => (
        <div className="rx-line">ردیف {i.toLocaleString("fa")}</div>
      )}
    />
  );
}
function Example({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rx-example">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function ExtendedExamples() {
  const [d, date] = useState(localDay),
    [path, setPath] = useState<string[]>([]),
    [node, select] = useState("web"),
    [picked, transfer] = useState<string[]>(["ui"]),
    [stars, rate] = useState(4),
    [color, paint] = useState("#493498"),
    [text, write] = useState(
      "https://drmojtaba60.github.io/roozin-react-miniapps/",
    ),
    [brand, toggle] = useState(true),
    [locked, lock] = useState(true);
  return (
    <U.Card>
      <h2>نمونه‌های تعاملی</h2>
      <U.Tabs
        label="دستهٔ کامپوننت‌ها"
        items={[
          {
            id: "form",
            title: "ورودی‌ها",
            icon: <SlidersHorizontal />,
            content: (
              <div className="rx-grid">
                <Example title="کلید تغییر وضعیت">
                  <U.Stack horizontal>
                    <U.Switch defaultChecked label="فعال" />
                    <U.Switch label="اعلان" disabled={locked} />
                    <U.Button
                      size="sm"
                      variant="outline"
                      onClick={() => lock(!locked)}
                    >
                      {locked ? "فعال کردن" : "غیرفعال کردن"}
                    </U.Button>
                  </U.Stack>
                </Example>
                <Example title="امتیاز و انتخاب">
                  <U.Rate label="امتیاز" value={stars} onChange={rate} />
                  <U.Checkbox label="ثبت در علاقه‌مندی‌ها" />
                </Example>
                <Example title="تکمیل خودکار">
                  <U.AutoComplete
                    label="مهارت"
                    options={options.map((o) => o.label)}
                  />
                  <U.Select label="تخصص" options={options} />
                </Example>
                <Example title="عدد و زمان">
                  <U.InputNumber label="تعداد" min={1} defaultValue={2} />
                  <U.TimePicker label="ساعت" defaultValue="09:30" />
                </Example>
              </div>
            ),
          },
          {
            id: "date",
            title: "تقویم‌ها",
            icon: <CalendarDays />,
            content: (
              <div className="rx-grid">
                {(["persian", "gregory"] as const).map((system) => (
                  <Example
                    key={system}
                    title={system === "persian" ? "هجری شمسی" : "میلادی"}
                  >
                    <U.DatePicker
                      label={
                        system === "persian" ? "تاریخ شمسی" : "تاریخ میلادی"
                      }
                      system={system}
                      value={d}
                      onChange={date}
                    />
                    <U.Calendar
                      key={d}
                      system={system}
                      value={d}
                      onChange={date}
                      renderDay={(day) =>
                        day === localDay() ? <span className="rx-dot" /> : null
                      }
                    />
                  </Example>
                ))}
              </div>
            ),
          },
          {
            id: "tree",
            title: "انتخاب پیشرفته",
            icon: <FolderTree />,
            content: (
              <U.Stack>
                <div className="rx-grid">
                  <Example title="انتخاب آبشاری">
                    <U.Cascader
                      label="حوزه"
                      options={tree}
                      value={path}
                      onChange={setPath}
                    />
                  </Example>
                  <Example title="انتخاب درختی">
                    <U.TreeSelect
                      label="تخصص"
                      options={tree}
                      value={node}
                      onChange={select}
                    />
                  </Example>
                </div>
                <Example title="انتقال بین دو فهرست">
                  <U.Transfer
                    options={options}
                    value={picked}
                    onChange={transfer}
                  />
                </Example>
              </U.Stack>
            ),
          },
          {
            id: "media",
            title: "رسانه و فایل",
            icon: <Images />,
            content: (
              <div className="rx-grid">
                <Example title="کد QR">
                  <U.Input
                    label="متن یا نشانی"
                    dir="auto"
                    value={text}
                    onChange={(e) => write(e.target.value)}
                  />
                  <U.ColorPicker
                    label="رنگ کد"
                    value={color}
                    onChange={paint}
                  />
                  <U.Switch
                    label="لوگوی روزین"
                    checked={brand}
                    onCheckedChange={toggle}
                  />
                  <U.QRCode
                    value={text}
                    color={color}
                    logo={brand ? logo : undefined}
                  />
                </Example>
                <Example title="انتخاب و رها کردن فایل">
                  <p>در این نمونه فایل فقط روی دستگاه شما انتخاب می‌شود.</p>
                  <U.Upload />
                </Example>
                <Example title="تصویر و نشان">
                  <U.Stack horizontal>
                    <U.Badge count={8} tone="danger">
                      <U.Avatar name="روزین" src={logo} />
                    </U.Badge>
                    <U.Avatar name="کاربر" icon={<User />} />
                    <U.Avatar name="سارا مرادی" />
                    <U.Badge tone="success">آنلاین</U.Badge>
                  </U.Stack>
                  <U.Stack horizontal>
                    {(["click", "hover"] as const).map((mode) => (
                      <U.Popover
                        key={mode}
                        mode={mode}
                        label="راهنمای نمونه"
                        trigger={
                          <U.Button variant="soft">
                            {mode === "click" ? "کلیک" : "اشاره با ماوس"}
                          </U.Button>
                        }
                      >
                        اطلاعات بیشتر دربارهٔ روزین
                      </U.Popover>
                    ))}
                  </U.Stack>
                </Example>
                <Example title="اسلایدها">
                  <U.Carousel
                    label="معرفی روزین"
                    slides={[
                      "برنامه‌ریزی روزانه",
                      "پیگیری عادت‌ها",
                      "مدیریت هزینه‌ها",
                    ].map((s, i) => (
                      <div className="rx-slide" key={s} data-index={i}>
                        <Check />
                        {s}
                      </div>
                    ))}
                  />
                </Example>
              </div>
            ),
          },
          {
            id: "list",
            title: "فهرست‌ها",
            icon: <List />,
            content: (
              <div className="rx-grid">
                <Example title="فهرست مجازی · ۱۰ هزار ردیف">
                  <Lists />
                </Example>
                <Example title="پنل بازشونده">
                  <U.Collapse
                    defaultValue={["empty"]}
                    items={[
                      {
                        id: "empty",
                        title: "وضعیت خالی",
                        content: (
                          <U.Empty
                            icon={<Plus />}
                            title="هنوز موردی ثبت نشده است"
                          />
                        ),
                      },
                      {
                        id: "help",
                        title: "دربارهٔ فهرست",
                        content:
                          "فقط سطرهای نزدیک به دید کاربر نمایش داده می‌شوند.",
                      },
                    ]}
                  />
                </Example>
              </div>
            ),
          },
        ]}
      />
    </U.Card>
  );
}
