<?php
// بيانات الاتصال - تأكد من صحتها هنا قبل التشغيل
$ip = "192.168.1.30"; // عنوان الميكروتك
$user = "admin";       // اسم المستخدم في الميكروتك
$pass = "123456";      // كلمة السر (اتركها فارغة "" إذا لم يكن هناك كلمة سر)
$port = 8728;         // بورت الـ API الافتراضي

echo "<h2>🔍 فحص الاتصال بسيرفر غزلان نت (الميكروتك)</h2>";
echo "<hr>";

// الخطوة 1: فحص هل البورت مفتوح أساساً؟
echo "1️⃣ فحص فتح المنفذ (Socket Check)... ";
$connection = @fsockopen($ip, $port, $errno, $errstr, 2);

if ($connection) {
    echo "<span style='color:green; font-weight:bold;'>✅ المنفذ $port مفتوح ومستعد للاتصال.</span><br>";
    fclose($connection);
} else {
    echo "<span style='color:red; font-weight:bold;'>❌ المنفذ $port مغلق!</span><br>";
    echo "خطأ رقم: $errno - السبب: $errstr <br>";
    echo "<b>الحل:</b> تأكد من تفعيل API من IP > Services في الميكروتك.<br>";
    exit(); // توقف هنا لأن المنفذ مغلق
}

// الخطوة 2: محاولة تسجيل الدخول عبر API
echo "2️⃣ محاولة تسجيل الدخول (API Login)... <br>";

require_once('routeros_api.class.php'); // تأكد أن ملف المكتبة موجود في نفس المجلد

$API = new RouterosAPI();
$API->debug = true; // تفعيل وضع التصحيح لرؤية التفاصيل

if ($API->connect($ip, $user, $pass)) {
    echo "<br><span style='color:green; font-weight:bold;'>🎊 مبروك! تم الاتصال بنجاح.</span><br>";
    
    // جلب معلومات الراوتر للتأكد
    $identity = $API->comm("/system/identity/print");
    echo "اسم الراوتر في الشبكة: " . $identity[0]['name'] . "<br>";
    
    $API->disconnect();
} else {
    echo "<br><span style='color:red; font-weight:bold;'>❌ فشل تسجيل الدخول.</span><br>";
    echo "<b>السبب المحتمل:</b> اسم المستخدم أو كلمة السر للميكروتك غير صحيحة.<br>";
}
?>