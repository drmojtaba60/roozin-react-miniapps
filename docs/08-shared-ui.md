# کتابخانهٔ مشترک رابط کاربری

> در libs/shared کامپوننت‌های قابل استفاده در همهٔ فیچرها را با React 19.3، TypeScript و Tailwind CSS 4.3 طراحی کن. امکان تنظیم رفتار و ظاهر را برای نیازهای متفاوت وب‌اپ فراهم کن.

صفحهٔ نمونه با افزودن `#/ui` به نشانی روزین باز می‌شود. در این صفحه فرم‌ها، پنجره‌ها، جدول و حالت‌های نمایش را بدون تغییر داده‌های کاربر امتحان کنید. کد صفحه فقط هنگام مراجعه به همین مسیر بارگذاری می‌شود.

## فهرست خروجی‌های عمومی

| حوزه | کامپوننت‌ها | تنظیمات و رفتار |
|---|---|---|
| عمل | Button، IconButton، ButtonGroup، Segmented | چهار ظاهر، شش رنگ معنایی، سه اندازه، آیکون، busy و انتخاب کنترل‌شده |
| متن و فرم | Field، Input، Textarea، PasswordInput، SearchInput، NumberInput، TimeInput، MoneyInput | برچسب، راهنما، خطای متصل به ورودی و ویژگی‌های بومی HTML |
| انتخاب | Select، Autocomplete، Checkbox، CheckboxGroup، RadioGroup، Switch، Slider، TagsInput، JalaliDatePicker | انتخاب تکی و چندگانه، پیشنهاد متنی، محدودیت تعداد و تاریخ جلالی |
| فایل | FileInput، FileDropzone | دریافت محلی فایل، انتخاب چندگانه و محدودیت حجم در Dropzone |
| تعامل | Modal، Drawer، ConfirmDialog، DropdownMenu، Tooltip، Popover | مدیریت فوکوس با Radix، پشتیبانی از Escape و جهت راست‌به‌چپ |
| ناوبری | Tabs، Steps، Accordion، Breadcrumbs | پنل‌های کنترل‌شده، مرحلهٔ جاری، بازشدن چند بخش |
| داده | DataTable، Pagination | مدل جنریک، جست‌وجوی فارسی، مرتب‌سازی، انتخاب سطر، صفحه‌بندی و حالت‌های انتظار و خطا |
| نمایش | Card، StatCard، Stack، Divider، Avatar، Badge | ترکیب محتوا، رنگ معنایی و تصویر جایگزین |
| بازخورد | Alert، EmptyState، Spinner، Skeleton، Progress، ErrorBoundary | مدیریت خطای رندر، تلاش مجدد و وضعیت داده |
| سراسری | UIProvider، RoozinLogo، RoozinSymbol | جهت، اعلان‌های Sonner و نشان برند |

## نحوهٔ استفاده

از [درگاه عمومی](../libs/shared/ui/index.ts) وارد کنید. برای نمونه در فایل نمای یک فیچر زیر libs/features/name/ui/views از مسیر زیر استفاده می‌شود.

```tsx
import { Button, Input, Stack, toast } from "../../../../shared/ui";

export function Demo() {
  return (
    <form onSubmit={event => {
      event.preventDefault();
      toast.success("فرم معتبر است");
    }}>
      <Stack>
        <Input label="عنوان" name="title" required maxLength={80} />
        <Button type="submit" variant="solid" tone="brand">بررسی</Button>
      </Stack>
    </form>
  );
}
```

دکمه به صورت پیش‌فرض فرم را ارسال نمی‌کند. برای IconButton عنوان دسترس‌پذیر تعیین کنید. Modal را به صورت شرطی نصب کنید و در close از درخت خارج کنید. برای فرم‌های ویرایشی خروج با کلیک بیرون پیش‌فرض غیرفعال است. UIProvider یک بار در پوسته نصب می‌شود.

### قرارداد جدول

در [مثال تعاملی](../libs/shared/gallery.tsx) مقدار read برای جست‌وجو و ترتیب، و render برای نمایش استفاده می‌شود. rowKey باید یکتا و پایدار باشد. selection.keys را والد نگه می‌دارد. انتخاب کل صفحه، انتخاب سطرهای صفحات دیگر را حفظ می‌کند. این جدول برای آرایهٔ محلی است. برای داده‌های بسیار حجیم به مجازی‌سازی یا صفحه‌بندی سرور نیاز دارید.

### مرز مسئولیت‌ها

MoneyInput متن را حفظ می‌کند. اعتبارسنجی مبلغ در فیچر هزینه است. FileDropzone فایل را به onFiles تحویل می‌دهد و آن را ارسال نمی‌کند. ErrorBoundary خطاهای رندر را می‌گیرد. خطاهای درخواست یا رویداد باید در خود فیچر مدیریت شوند.

### آزمون

با npm test منطق داده‌ها و با npm run build سازگاری TypeScript و خروجی Vite را بررسی کنید. در صفحهٔ نمونه، جدول را مرتب کنید، میان صفحات جابه‌جا شوید، پنجره را با Escape ببندید و در تم تاریک و روشن کنترل‌ها را با صفحه‌کلید امتحان کنید.
