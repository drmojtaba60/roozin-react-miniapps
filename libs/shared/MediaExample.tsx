import { useState } from "react";
import { Card, Stack, Segmented, Skeleton, ImageViewer } from "./ui";
const images = [
  ["dallas-creek", "رودخانه"],
  ["flower-meadow", "دشت گل"],
  ["coral", "مرجان‌ها"],
  ["parthenon", "پارتنون"],
].map(([file, alt]) => ({
  src: import.meta.env.BASE_URL + "views/" + file + "-square.webp",
  alt,
}));
export function MediaExample() {
  const [animation, set] = useState<"wave" | "pulse" | "none">("wave");
  return (
    <Card>
      <Stack>
        <h2>نمایش تصاویر با زوم</h2>
        <p className="text-sm opacity-75">
          عکس را باز کنید و با دوبار کلیک یا چرخ ماوس بزرگ کنید. برای دیدن
          جزئیات، تصویر را بکشید.
        </p>
        <ImageViewer images={images} />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <h2>اسکلتون بارگذاری</h2>
          <Segmented
            label="انیمیشن اسکلتون"
            value={animation}
            onChange={set}
            options={[
              { value: "wave", label: "موجی" },
              { value: "pulse", label: "ضربانی" },
              { value: "none", label: "ثابت" },
            ]}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="flex items-center gap-4">
              <Skeleton
                animation={animation}
                variant={n === 1 ? "circle" : "rect"}
                width={72}
                height={72}
                className="shrink-0"
              />
              <Skeleton animation={animation} variant="text" lines={3} />
            </div>
          ))}
        </div>
      </Stack>
    </Card>
  );
}
