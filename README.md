<p align="center">
  <img src="screenshots/pasarguard-logo.svg" alt="PasarGuard" width="120" height="120">
</p>

# قالب‌های صفحهٔ اشتراک پاسارگارد

ده قالب ساده و مینیمال برای صفحهٔ اشتراک پنل [پاسارگارد](https://github.com/PasarGuard). هر قالب یک فایل `index.html` مستقل است: بدون CDN، بدون فونت خارجی و بدون هیچ درخواست به سرورهای ثالث. لوگوی رسمی پاسارگارد و آیکون واقعی برنامه‌ها داخل خود فایل تعبیه شده‌اند.

**[English](README.en.md)**

## نمونه‌ها

شمارهٔ هر قالب همان شمارهٔ آن در منوی اینستالر است. روی هر عکس کلیک کنید تا با کیفیت کامل باز شود.

### 1. [Bento](templates/bento/) — یک صفحهٔ اسکرولی ساده، بدون نوار پایین

[<img src="screenshots/bento-preview.svg?v=3" width="1000" alt="bento preview">](screenshots/bento-preview.svg)

### 2. [Aurora](templates/aurora/) — منوی انتخابی بالای صفحه

[<img src="screenshots/aurora-preview.svg?v=3" width="1000" alt="aurora preview">](screenshots/aurora-preview.svg)

### 3. [Midnight](templates/midnight/) — مشکی خالص، جزئیات با شیت پایین

[<img src="screenshots/midnight-preview.svg?v=3" width="1000" alt="midnight preview">](screenshots/midnight-preview.svg)

### 4. [Liquid](templates/liquid/) — نوار تب شناور و ستون باریک موبایلی

[<img src="screenshots/liquid-preview.svg?v=3" width="1000" alt="liquid preview">](screenshots/liquid-preview.svg)

### 5. [Ocean](templates/neon/) — چیپ‌های بخش و سایدبار دسکتاپ

[<img src="screenshots/neon-preview.svg?v=3" width="1000" alt="neon preview">](screenshots/neon-preview.svg)

### 6. [Jade](templates/royal/) — کارت‌های روی هم، فیروزه‌ای و کرم

[<img src="screenshots/royal-preview.svg?v=3" width="1000" alt="royal preview">](screenshots/royal-preview.svg)

### 7. [Minimal](templates/minimal/) — بدون کارت، تایپ درشت و خط‌های نازک

[<img src="screenshots/minimal-preview.svg?v=3" width="1000" alt="minimal preview">](screenshots/minimal-preview.svg)

### 8. [Graphite](templates/rgb/) — داشبورد جمع‌وجور، آکاردئون موبایل

[<img src="screenshots/rgb-preview.svg?v=3" width="1000" alt="rgb preview">](screenshots/rgb-preview.svg)

### 9. [Sage](templates/nature/) — خانهٔ آرام، سرور و برنامه با شیت پایین

[<img src="screenshots/nature-preview.svg?v=3" width="1000" alt="nature preview">](screenshots/nature-preview.svg)

### 10. [Indigo](templates/orbit/) — نیلی تیره، کارت‌های افقی

[<img src="screenshots/orbit-preview.svg?v=3" width="1000" alt="orbit preview">](screenshots/orbit-preview.svg)

## نصب با اینستالر همگانی

روی سرور پنل این دستور را اجرا کنید و شمارهٔ قالب موردنظر را از منو انتخاب کنید (۱ = Bento):

```bash
curl -fsSL https://raw.githubusercontent.com/Namiz4n/pasarguard-subscription-templates/main/install.sh | sudo bash
```

اینستالر قالب انتخابی را دانلود می‌کند، از قالب قبلی بکاپ می‌گیرد و تنظیمات لازم را در `/opt/pasarguard/.env` اعمال می‌کند. **نیازی به ری‌استارت پنل نیست** و قالب بلافاصله اعمال می‌شود. نصب مستقیم با شماره هم ممکن است: `install.sh 1` و به‌روزرسانی قالب نصب‌شده با `install.sh --update`.

## امکانات (در همهٔ طرح‌ها)

- طراحی ساده و مینیمال: لیست‌های گروهی، کارت‌های گرد، چیدمان و ناوبری مخصوص هر طرح و متن خوانا با کنتراست بالا.
- **کاتالوگ داخلی برنامه‌ها با آیکون واقعی و افزودن اشتراک با یک لمس**: v2rayNG، Happ، Hiddify، sing-box، NekoBox (اندروید)؛ Streisand، Happ، sing-box، FoXray، Shadowrocket، V2Box (آیفون)؛ v2rayN، Hiddify، NekoRay (ویندوز)؛ Streisand، Hiddify، sing-box، FoXray (مک). اگر پنل برنامه‌ای تعریف کرده باشد همان‌ها اولویت دارند و بقیه از کاتالوگ داخلی کامل می‌شوند. سیستم‌عامل کاربر خودکار تشخیص داده می‌شود.
- لوگوی رسمی پاسارگارد در هدر همهٔ قالب‌ها.
- تغییر زبان **فارسی / انگلیسی** با RTL/LTR کامل؛ پیش‌فرض فارسی و تاریخ انقضا به‌صورت **جلالی**.
- وضعیت اشتراک، حجم مصرف‌شده و باقی‌مانده (شامل نامحدود و بدون انقضا)، روزهای باقی‌مانده و هشدار کمبود حجم یا نزدیک‌شدن انقضا.
- یادداشت کاربر به‌صورت کارت جدا، آخرین اتصال و ظرفیت مجاز دستگاه در کارت اصلی، نمودار مصرف با حالت روز/هفته، و هشدارهای پلن بعدی/مهلت فعال‌سازی/حذف خودکار؛ هرکدام فقط وقتی در پنل باشد نشان داده می‌شود.
- **فرمت‌های اشتراک**: Links، Links (Base64)، Xray، WireGuard، sing-box، Clash، Clash Meta و Outline با کپی، QR و دانلود برای هر فرمت.
- دکمهٔ پشتیبانی (فقط با لینک کامل)، عنوان پروفایل پنل، و برای برنامه‌های پنل: آموزش، برچسب پیشنهادی و فرمت پیشنهادی.
- بنر اطلاعیهٔ پنل، کپی لینک اشتراک و **QR ساخته‌شده روی دستگاه**.
- لیست سرورهای قابل جستجو با برچسب پروتکل، کپی و QR هر کانفیگ و دانلود `.conf` برای WireGuard.
- نمودار مصرف اخیر (در صورت ارائهٔ داده از پنل)، دکمهٔ به‌روزرسانی، واکنش‌گرا برای موبایل/تبلت/دسکتاپ.
