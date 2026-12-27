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

این نمونهٔ فرانت‌اند اطلاعات آزمایشی را بین تب‌های یک مرورگر روی یک مبدأ به اشتراک می‌گذارد. برای استفادهٔ واقعی، هویت و مجوزها را سمت سرور بررسی کنید و داده‌ها را به API امن منتقل کنید. اجرای `npm run build` همچنان مخصوص روزین است و پوشه dist را بازسازی می‌کند.
