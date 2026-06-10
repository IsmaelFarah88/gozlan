@echo off
chcp 65001 >nul
title شبكة غزلان نت - إعادة تشغيل الخدمة

:: Check for administrative privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [=] جاري طلب صلاحيات المسؤول للتشغيل...
    powershell -Command "Start-Process -FilePath '%0' -ArgumentList 'elevated' -Verb RunAs"
    exit /b
)

cls
echo ====================================================
echo      🌐 شبكة غزلان نت - إعادة تشغيل خادم التطبيق 🌐
echo ====================================================
echo.

set TaskName=GhazlanNetService

:: Check if scheduled task exists
schtasks /query /tn "%TaskName%" >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ لم يتم العثور على خدمة "%TaskName%" مثبتة كخدمة ويندوز مجدولة!
    echo.
    echo [تلميح] يمكنك تثبيت الخدمة أولاً عن طريق تشغيل ملف: setup.bat واختيار خيار تثبيت الخدمة.
    echo.
    echo هل ترغب في تشغيل الخادم يدوياً الآن في وضع الإنتاج؟ (دون تثبيت كخدمة)
    set /p runmanual="أدخل (Y) للتشغيل اليدوي، أو أي زر آخر للخروج: "
    if /i "%runmanual%"=="Y" (
        echo 🚀 جاري تشغيل التطبيق يدوياً...
        npm run start
    )
    exit /b
)

echo 🔄 جاري إيقاف الخدمة الحالية لـ "%TaskName%"...
schtasks /end /tn "%TaskName%" >nul 2>&1
if %errorlevel% eq 0 (
    echo ✔ تم إيقاف الجلسة النشطة للخدمة بنجاح.
) else (
    echo ℹ️ الخدمة لم تكن قيد التشغيل أو توقفت بالفعل.
)

timeout /t 2 /nobreak >nul

echo 🚀 جاري تشغيل الخدمة مجدداً...
schtasks /run /tn "%TaskName%" >nul 2>&1
if %errorlevel% eq 0 (
    echo ✔ تم إرسال أمر التشغيل بنجاح للخدمة "%TaskName%".
    echo.
    echo 🎉 الخدمة تعمل الآن في الخلفية وتعمل تلقائياً عند إقلاع اللابتوب.
) else (
    echo ❌ حدث خطأ أثناء تشغيل الخدمة! الرجاء التأكد من موجه المهام (Task Scheduler).
)

echo.
echo ====================================================
echo 📋 حالة الخدمة الحالية:
schtasks /query /tn "%TaskName%" /fo LIST | findstr /i "Status TaskName Run"
echo ====================================================
echo.
pause
