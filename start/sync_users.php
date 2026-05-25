<?php
// استدعاء ملفات النظام الأساسية
include_once('config.php'); 
include_once('header.php'); 
// لا حاجة لـ require 'routeros_api.class.php' لأننا استدعيناه داخل config.php

// جلب الأسعار الافتراضية من الإعدادات (تأكد من وجود جدول settings في قاعدتك)
$settings_res = mysqli_query($conn, "SELECT * FROM settings WHERE id=1");
$set = mysqli_fetch_assoc($settings_res);

echo "<div style='background: #121212; padding: 40px; border-radius: 25px; border: 1px solid #c5a059; max-width: 900px; margin: 40px auto; font-family: Cairo; color: white;'>";
echo "<h1 style='text-align: center; color: #c5a059; font-size: 35px; font-weight: 900;'>🦌 نظام مزامنة غزلان نت</h1><hr style='border-color: #333;'>";

// ملاحظة: المتغير $API تم تعريفه مسبقاً في ملف config.php
// سنستخدم $router_ip و $router_user و $router_pass التي عرفناها في config.php

if ($API->connect($router_ip, $router_user, $router_pass)) {
    
    $secrets = $API->comm("/ppp/secret/print");
    $added = 0;
    $exists = 0;

    if (!empty($secrets)) {
        foreach ($secrets as $user) {
            $username = mysqli_real_escape_string($conn, $user['name']);
            $password = mysqli_real_escape_string($conn, $user['password']);
            $profile  = mysqli_real_escape_string($conn, $user['profile']);
            $comment  = mysqli_real_escape_string($conn, $user['comment'] ?? $username);

            // فحص هل اليوزر موجود بالقاعدة؟
            $check = mysqli_query($conn, "SELECT id FROM subscribers WHERE username = '$username'");
            
            if (mysqli_num_rows($check) == 0) {
                $expiry = date('Y-m-d', strtotime('+30 days'));
                
                // تحديد السعر ذكياً بناءً على اسم البروفايل (من كودك القديم)
                $price = $set['plan_2m_price'] ?? 0; // افتراضي
                if (strpos($profile, '4M') !== false) $price = $set['plan_4m_price'] ?? 0;
                if (strpos($profile, '8M') !== false) $price = $set['plan_8m_price'] ?? 0;
                if (strpos($profile, '16M') !== false) $price = $set['plan_16m_price'] ?? 0;
                if (strpos($profile, '24M') !== false) $price = $set['plan_24m_price'] ?? 0;

                // إدخال المشترك الجديد للقاعدة
                $sql = "INSERT INTO subscribers (username, password, fullname, phone, plan_name, price, expiry_date, status) 
                        VALUES ('$username', '$password', '$comment', '0966655202', '$profile', '$price', '$expiry', 'active')";
                
                if(mysqli_query($conn, $sql)) {
                    echo "<div style='padding:12px; border-bottom:1px solid #222; color:#00ff88; background: rgba(0,255,136,0.05); margin-bottom:5px; border-radius:10px;'>✅ تم سحب: <b>$username</b> ($profile)</div>";
                    $added++;
                }
            } else {
                $exists++;
            }
        }
    }
    $API->disconnect();

    echo "<div style='margin-top:30px; padding:25px; background:#1a1a1a; border: 1px solid #333; border-radius:20px; text-align:center;'>";
    echo "<h2 style='margin:0; color: #c5a059;'>📊 تقرير المزامنة</h2>";
    echo "<p style='font-size:22px; margin: 15px 0;'>تم استيراد: <span style='color:#00ff88; font-weight:bold;'>$added</span> مشترك جديد</p>";
    echo "<p style='font-size:18px; color:#888;'>موجود مسبقاً في غزلان نت: $exists مشترك</p>";
    echo "</div>";

} else {
    echo "<div style='text-align:center; padding:50px;'>";
    echo "<i class='fas fa-exclamation-triangle' style='font-size:70px; color:#ff4d4d;'></i>";
    echo "<h2 style='color:#ff4d4d; margin-top:20px;'>فشل الاتصال بجهاز الميكروتك!</h2>";
    echo "<p style='font-size:18px; color:#aaa;'>تأكد من الـ <b>IP: $router_ip</b> وتفعيل الـ <b>API</b> من Winbox</p>";
    echo "</div>";
}

echo "<a href='index.php' style='display:block; text-align:center; padding:18px; background:linear-gradient(45deg, #c5a059, #b08d4a); color:black; border-radius:15px; text-decoration:none; margin-top:25px; font-weight:900; font-size:18px;'>العودة للوحة التحكم</a>";
echo "</div>";

include 'footer.php';
?>