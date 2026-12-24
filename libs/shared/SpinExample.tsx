import { useEffect, useState } from "react";
import { Button, Card, Spin, Stack, Switch } from "./ui";

export function SpinExample() {
  const [busy, set] = useState(true);
  const [screen, show] = useState(false);
  useEffect(() => {
    if (!screen) return;
    const timer = setTimeout(() => show(false), 1800);
    return () => clearTimeout(timer);
  }, [screen]);
  return (
    <Card>
      <h2>وضعیت بارگذاری · Spin</h2>
      <Stack>
        <Stack horizontal>
          <Switch label="بارگذاری کارت" checked={busy} onCheckedChange={set} />
          <Button onClick={() => show(true)}>آزمایش تمام‌صفحه</Button>
        </Stack>
        <Spin spinning={busy} delay={150} label="دریافت گزارش…">
          <Card>
            <Stack>
              <strong>گزارش هفتگی</strong>
              <p>از ۱۲ کار این هفته، ۹ کار تکمیل شده است.</p>
              <Button variant="outline" onClick={() => set(true)}>
                بازخوانی گزارش
              </Button>
            </Stack>
          </Card>
        </Spin>
        <Spin fullscreen spinning={screen} size="lg" label="آماده‌سازی صفحه…" />
      </Stack>
    </Card>
  );
}
