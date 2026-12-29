# مدار | سه پنل تجاری

[راهنمای HTML و پرامپت‌های شش مرحله](docs/enterprise-architecture.html)

با Node.js 24 و `npm ci` شروع کنید. برای توسعه `npm run dev:enterprise` و برای ساخت و آزمون از دستورات زیر استفاده کنید.

```sh
npm run build:enterprise
npm run test:enterprise
npm run preview:enterprise
```

[فروشگاه](http://localhost:4311/customer/) · [عملیات](http://localhost:4311/admin/) · [تحویل](http://localhost:4311/pwa/)

اپ‌های Nx با نام‌های customer، admin و pwa در پوشه apps و فیچرها در libs/enterprise قرار دارند. برای ساخت مستقل از `npx nx build admin` و برای مشاهدهٔ گراف از `npx nx graph` استفاده کنید. خروجی هر پنل در dist/enterprise است. سرویس‌دهنده باید درخواست مسیرهای داخلی هر پنل را به index.html همان پنل هدایت کند.

داده‌های فروشگاه آزمایشی محلی‌اند. اجرای `npm run build` همچنان مخصوص روزین است و پوشه dist را بازسازی می‌کند.

## تقویم شخصی

[راهنمای طراحی و ناوبری سه پنل](docs/enterprise-workspace.html)

[طراحی فرم‌ها، جداول و صفحات داخلی](docs/enterprise-interiors.html)

[تعریف آدرس پایهٔ سفارشی](docs/enterprise-custom-base-url.html)

[مدیریت سرویس‌های هوش مصنوعی و تنظیمات SQLite](docs/enterprise-providers.html)

[گفتگوی شناور در سه پنل](docs/enterprise-floating-chat.html)

[گفتگو با مدل و تاریخچهٔ مدیریتی](docs/enterprise-model-chat.html) در مسیر `chat/` هر سه پنل

[دستیار خرید و پشتیبانی مدار](docs/enterprise-assistant.html) در تب راهنمای خرید

[مدیریت محصولات و دسته‌بندی درختی](docs/enterprise-products.html) در مدیریت و همراه با مسیر `products/` و در ویترین کاربر

[تماس با ما، سؤالات متداول و صندوق پشتیبانی](docs/enterprise-support.html) در مسیر `support/` هر سه پنل

[مدیریت نظرات کاربران و دربارهٔ ما](docs/enterprise-community.html) در مسیر `/admin/community/`

[اسلایدشوی خانه](docs/enterprise-slides.html) با مدیریت در `/admin/slides/` و نمایش در خانهٔ وب و همراه

[آپلود فایل با درصد واقعی و مدیریت فایل‌های خصوصی](docs/enterprise-files.html) در مسیر `files/` هر سه پنل

[مدیریت اعضای تیم و تغییر ترتیب کارت‌ها](docs/enterprise-team-members.html)

[مدیریت پروژه‌ها، اعضا و تسک‌های تیم](docs/enterprise-team.html) در مسیر `team/` هر سه پنل

[قرارهای ملاقات](docs/enterprise-appointments.html) · [رویدادهای شخصی](docs/enterprise-events.html)

هر سه پنل مسیرهای `appointments/` و `events/` دارند. داده‌ها برای هر حساب جدا ذخیره می‌شوند. ملاقات‌ها کنترل تداخل دارند و رویدادهای شخصی می‌توانند هم‌زمان یا تمام‌روز باشند.

## پروفایل و کاربران

[مدیریت گالری و نمایش تصاویر در PWA](docs/enterprise-gallery.html)


[ذخیره‌سازی محلی](docs/enterprise-local.html) · [طراحی همراه](docs/enterprise-mobile.html) · [Axios](docs/enterprise-axios.html)

با SDK دات‌نت ۱۰ در یک ترمینال `npm run api:enterprise` و در دیگری `npm run dev:enterprise` را اجرا کنید. در پورت 4310 مسیرهای /customer/profile/ و /pwa/profile/ حساب مشترک و /admin/users/ نشست مدیر دارد. ورود نمونه فقط برای توسعه محلی است. داده‌های نمونه در App_Data مستقل از داده‌های واقعی ذخیره می‌شوند.

برای استقرار، API را با محیط Production و HTTPS در همان مبدأ زیر /api قرار دهید. برای حساب آغازین متغیرهای Bootstrap__0__Email، Bootstrap__0__Name، Bootstrap__0__Role (admin یا customer) و Bootstrap__0__Password (حداقل ۱۴ نویسه از مخزن اسرار) را تنظیم کنید. برای حساب بعدی شماره را افزایش دهید. برای SQLite فضای پایدار و پشتیبان‌گیری در نظر بگیرید. برای مشاهده و تغییر پروفایل، API محلی باید در حال اجرا باشد. اینترنت لازم نیست. اطلاعات پروفایل و تصاویر در `server/Api/App_Data/demo.sqlite` ذخیره می‌شوند.

[پروفایل](docs/enterprise-profile.html) · [برش و ارسال](docs/enterprise-image-upload.html) · [کاربران](docs/enterprise-directory.html) · [سرور](docs/enterprise-api.html)

برای هر فیچر جدید، عملیات سمت سرور و کنترل دسترسی را در لایه‌های مربوط به آن پیاده کنید، آزمون‌ها را اجرا کنید و راهنمای HTML شامل هدف تجاری، قرارداد فنی، آزمون پذیرش و درخواست مرحله را در docs قرار دهید.
