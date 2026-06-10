@echo off
chcp 65001 >nul
title شبكة غزلان نت - إلغاء تثبيت الخدمة

:: Check for administrative privileges
net session >nul 2>&1
if %errorlevel% equ 0 goto admin_ok
echo [=] جاري طلب صلاحيات المسؤول للتشغيل...
powershell -Command "Start-Process -FilePath '%0' -ArgumentList 'elevated' -Verb RunAs"
exit /b
:admin_ok

cls
echo ====================================================
echo        🌐 شبكة غزلان نت - إلغاء تثبيت الخدمة 🌐
echo ====================================================
echo.

powershell -ExecutionPolicy Bypass -Command "& '%~dp0scripts\manage-service.ps1' -Action Uninstall"

echo.
echo ====================================================
echo 🎉 تم الانتهاء من عملية إزالة الخدمة!
echo ====================================================
pause
