# پنجرهٔ متنی و پویا با ModalService

[سرویس](../libs/shared/ui/ModalService.ts) همان Modal قبلی را از طریق [میزبان](../libs/shared/ui/ModalServiceHost.tsx) نمایش می‌دهد. میزبان یک بار در ریشهٔ planner نصب شده است. در برنامه‌ای دیگر یک ModalServiceHost در ریشه قرار دهید.

```tsx
import { ModalService, type ModalContentProps } from "./libs/shared/ui";

async function confirmName(name: string) {
  const result = await ModalService.open("انتخاب نام", "تأیید شود؟", name, {
    size: "sm", okText: "انتخاب", cancelText: "بازگشت",
  });
  if (result.ok) console.log(result.data);
}

function Choose({ payload, ok, cancel }: ModalContentProps<{ name: string }, string>) {
  return (
    <>
      <button onClick={() => ok(payload.name)}>{payload.name}</button>
      <button onClick={cancel}>لغو</button>
    </>
  );
}

async function chooseName() {
  const result = await ModalService.open("انتخاب", Choose, { name: "روزین" });
  if (result.ok) console.log(result.data);
}
```

متن ساده با دکمه‌های تأیید و لغو نمایش داده می‌شود. تأیید همان payload را برمی‌گرداند. برای محتوای پویا خود کامپوننت را بدهید. دکمه‌ها و اعتبارسنجی در اختیار کامپوننت هستند. آرگومان اول ModalContentProps نوع ورودی و آرگومان دوم نوع خروجی است.

گزینه‌های size، description، drawer، placement و dismissible مطابق Modal هستند. کلیک بیرون به‌طور پیش‌فرض پنجره را نمی‌بندد. لغو، ضربدر، Escape یا بستن از بیرون در صورت مجاز بودن، نتیجهٔ `{ ok: false, data: undefined }` دارند. خطای رندر در میزبان نیز درخواست را لغو می‌کند. برای تشخیص موفقیت از ok استفاده کنید چون خروجی معتبر می‌تواند صفر یا رشتهٔ خالی باشد.

درخواست‌ها به ترتیب نمایش داده می‌شوند. داخل پنجرهٔ فعال منتظر نتیجهٔ پنجرهٔ دوم نمانید چون باید ابتدا اولی بسته شود.

[نمونهٔ تعاملی](../libs/shared/ModalServiceExample.tsx) در مسیر `#/ui` قرار دارد. نام را در «فرم پویا» تغییر دهید و در «پیام متنی» نتیجه را بررسی کنید. تغییر نمونه فقط در حافظهٔ گالری است. آزمون‌های قرارداد سرویس با `npm test` اجرا می‌شوند.
