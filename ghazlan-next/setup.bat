@echo off
chcp 65001 >nul
title شبكة غزلان نت - معالج التثبيت والخدمة

:: Check for administrative privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [=] جاري طلب صلاحيات المسؤول للتشغيل...
    powershell -Command "Start-Process -FilePath '%0' -ArgumentList 'elevated' -Verb RunAs"
    exit /b
)

cls
echo ====================================================
echo        🌐 شبكة غزلان نت - معالج التثبيت والنقل 🌐
echo ====================================================
echo.

:: 1. Check Node.js
echo [1/6] فحص بيئة عمل Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ لم يتم العثور على Node.js!
    echo الرجاء تحميل وتثبيت إصدار Node.js (إصدار 18 أو أحدث) من الموقع الرسمي: https://nodejs.org
    echo ثم أعد تشغيل هذا السكربت.
    pause
    exit /b
)
echo ✔ Node.js مثبت بنجاح.
echo.

:: 2. Setup Environment Variables
echo [2/6] إعداد ملف البيئة (.env.local)...
if not exist .env.local (
    echo ⚙️ لم يتم العثور على ملف .env.local، سيتم إنشاؤه الآن...
    copy .env.example .env.local >nul
    echo ✔ تم إنشاء ملف .env.local افتراضي.
) else (
    echo ✔ ملف .env.local موجود مسبقاً.
)
echo.

:: 3. Run npm install
echo [3/6] تثبيت الحزم والمكتبات المطلوبة (npm install)...
echo قد يستغرق هذا بضع دقائق، يرجى الانتظار...
call npm install
if %errorlevel% neq 0 (
    echo ❌ فشل تثبيت المكتبات! يرجى التأكد من اتصال الإنترنت وحاول مجدداً.
    pause
    exit /b
)
echo ✔ تم تثبيت الحزم بنجاح.
echo.

:: 4. Build Next.js app
echo [4/6] بناء وتجهيز تطبيق Next.js للإنتاج (npm run build)...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ فشل بناء التطبيق! يرجى مراجعة الأخطاء أعلاه.
    pause
    exit /b
)
echo ✔ تم بناء التطبيق بنجاح.
echo.

:: 5. Option to Clean DB
echo [5/6] خيار تهيئة قاعدة البيانات...
echo هل ترغب في تفريغ قاعدة البيانات والبدء ببيانات نظيفة؟
echo (ملاحظة: سيتم مسح المشتركين والفواتير والتذاكر والعمليات الحركية مع الحفاظ على حساب المدير الافتراضي admin/admin123)
set /p cleandb="أدخل (Y) للموافقة، أو أي زر آخر للتخطي: "
if /i "%cleandb%"=="Y" (
    echo 🧹 جاري تهيئة وتنظيف قاعدة البيانات...
    node scripts/db-clean.js
) else (
    echo ⏭️ تم تخطي تهيئة قاعدة البيانات.
)
echo.

:: 6. Setup Windows Service
echo [6/6] تثبيت الخدمة التلقائية...
echo هل ترغب في تثبيت التطبيق كخدمة ويندوز تعمل في الخلفية تلقائياً عند إقلاع اللابتوب؟
set /p installsvc="أدخل (Y) للموافقة، أو أي زر آخر للتخطي: "
if /i "%installsvc%"=="Y" (
    powershell -ExecutionPolicy Bypass -Command "& '%~dp0scripts\manage-service.ps1' -Action Install"
) else (
    echo ⏭️ تم تخطي تثبيت الخدمة. يمكنك تشغيل التطبيق يدوياً لاحقاً.
)
echo.

echo ====================================================
echo 🎉 تم الانتهاء من عملية الإعداد بنجاح!
echo ====================================================
pause
