import { useState } from "react";
import {
  ClipboardCheck,
  PackageCheck,
  Truck,
  MapPin,
  ArrowLeftRight,
  ArrowDownUp,
} from "lucide-react";
import {
  Timeline,
  type TimelineItem,
  type TimelineProps,
  Card,
  Stack,
  Segmented,
  Button,
  ModalService,
} from "./ui";

const steps: TimelineItem[] = [
  {
    id: "order",
    title: "ثبت سفارش",
    time: "۰۸:۱۵",
    status: "done",
    icon: <ClipboardCheck />,
    description: "پرداخت تأیید شد و سفارش به انبار رسید.",
  },
  {
    id: "pack",
    title: "آماده‌سازی",
    time: "۰۹:۳۰",
    status: "done",
    icon: <PackageCheck />,
    description: "کنترل کیفیت و بسته‌بندی به پایان رسید.",
  },
  {
    id: "ship",
    title: "در مسیر تحویل",
    time: "۱۱:۴۵",
    status: "active",
    icon: <Truck />,
    description: "بسته از مرکز توزیع به مقصد شما حرکت کرد.",
  },
  {
    id: "home",
    title: "تحویل در مقصد",
    time: "تا ۱۶:۰۰",
    status: "pending",
    icon: <MapPin />,
    description: "هنگام دریافت، کد تحویل را به پیک اعلام کنید.",
  },
];

export function TimelineExample() {
  const [orientation, orient] =
    useState<NonNullable<TimelineProps["orientation"]>>("horizontal");
  const [variant, style] =
    useState<NonNullable<TimelineProps["variant"]>>("card");
  const [marker, mark] = useState<NonNullable<TimelineProps["marker"]>>("icon");
  const [alternate, alternateSides] = useState(false);
  const [reverse, reverseOrder] = useState(false);
  const [dashed, dash] = useState(false);
  const [error, simulate] = useState(false);
  const items = steps.map((item) =>
    error && item.id === "ship"
      ? {
          ...item,
          title: "توقف ارسال",
          status: "error" as const,
          icon: undefined,
          description: "برای ادامهٔ ارسال، نشانی گیرنده را بررسی کنید.",
        }
      : item,
  );
  return (
    <Card>
      <Stack>
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <h2>خط زمانی سفارش</h2>
          <Segmented
            label="جهت خط زمانی"
            value={orientation}
            onChange={orient}
            options={[
              { value: "horizontal", label: "افقی", icon: <ArrowLeftRight /> },
              { value: "vertical", label: "عمودی", icon: <ArrowDownUp /> },
            ]}
          />
        </div>
        <Timeline
          {...{
            items,
            orientation,
            variant,
            marker,
            reverse,
            alternate,
            dashed,
          }}
          label="مراحل ارسال سفارش"
          onSelect={(item) => {
            void ModalService.open(
              item.title,
              String(item.description),
              item.id,
              {
                size: "sm",
                description: item.time,
                okText: "متوجه شدم",
                dismissible: true,
              },
            );
          }}
        />
        <Stack horizontal>
          <Segmented
            label="ظاهر مراحل"
            value={variant}
            onChange={style}
            options={[
              { value: "card", label: "کارت" },
              { value: "plain", label: "ساده" },
              { value: "compact", label: "فشرده" },
            ]}
          />
          <Segmented
            label="نشانگر مراحل"
            value={marker}
            onChange={mark}
            options={[
              { value: "icon", label: "آیکون" },
              { value: "number", label: "شماره" },
              { value: "dot", label: "نقطه" },
            ]}
          />
          {orientation === "vertical" && (
            <Button
              variant={alternate ? "soft" : "outline"}
              aria-pressed={alternate}
              onClick={() => alternateSides(!alternate)}
            >
              دوطرفه
            </Button>
          )}
          <Button
            variant={reverse ? "soft" : "outline"}
            aria-pressed={reverse}
            onClick={() => reverseOrder(!reverse)}
          >
            ترتیب معکوس
          </Button>
          <Button
            variant={dashed ? "soft" : "outline"}
            aria-pressed={dashed}
            onClick={() => dash(!dashed)}
          >
            خط‌چین
          </Button>
          <Button
            tone="danger"
            variant={error ? "soft" : "outline"}
            aria-pressed={error}
            onClick={() => simulate(!error)}
          >
            نمایش خطا
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}
