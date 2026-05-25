<?php
include 'config.php';
include 'routeros_api.class.php'; 
session_start();

// حماية الصفحة
if (!isset($_SESSION['admin'])) {
    header("Location: login.php");
    exit();
}

$api = new RouterosAPI();

// إعدادات الميكروتك
$mk_host = "192.168.1.30"; 
$mk_user = "admin";
$mk_pass = "123456"; 

echo "<body style='background:#000; color:#d4af37; font-family:Cairo, Arial; text-align:center; padding-top:50px; direction:rtl;'>";
echo "<h2 style='filter: drop-shadow(0 0 10px #d4af37);'>🚀 جاري تنظيف شبكة غزلان نت من الحسابات المنتهية...</h2>";

// جلب المشتركين المنتهين (تاريخ اليوم أو أصغر)
$today = date('Y-m-d');
$sql = "SELECT username FROM subscribers WHERE expiry_date <= '$today'";
$result = mysqli_query($conn, $sql);

if (mysqli_num_rows($result) > 0) {
    if ($api->connect($mk_host, $mk_user, $mk_pass)) {
        
        while ($row = mysqli_fetch_assoc($result)) {
            $user = $row['username'];

            // 1. تعطيل اليوزر في PPP Secrets (جلب الـ ID أولاً)
            $api->write('/ppp/secret/print', false);
            $api->write('?name=' . $user, true);
            $secret_data = $api->read();

            if (!empty($secret_data)) {
                $secret_id = $secret_data[0]['.id'];
                $api->write('/ppp/secret/set', false);
                $api->write('=.id=' . $secret_id, false);
                $api->write('=disabled=yes', true);
                $api->read();
                echo "🚫 تم تعطيل الحساب: <b style='color:#fff;'>$user</b><br>";
            }

            // 2. طرد اليوزر من Active Connections (جلب الـ ID أولاً)
            $api->write('/ppp/active/print', false);
            $api->write('?name=' . $user, true);
            $active_data = $api->read();

            if (!empty($active_data)) {
                foreach ($active_data as $session) {
                    $active_id = $session['.id'];
                    $api->write('/ppp/active/remove', false);
                    $api->write('=.id=' . $active_id, true);
                    $api->read();
                    echo "⚡ تم فصل الاتصال النشط لـ: <b style='color:#ef4444;'>$user</b> فوراً<br>";
                }
            }
        }
        
        $api->disconnect();
        echo "<h3 style='color:#22c55e;'>✅ تمت المهمة بنجاح يا أمجد!</h3>";
    } else {
        echo "<h3 style='color:#ef4444;'>❌ فشل الاتصال! تأكد أن الـ API مفعل في الميكروتك (IP > Services > winbox/api).</h3>";
    }
} else {
    echo "<h3>🙌 لا يوجد مشتركون منتهون حالياً. الشبكة نظيفة!</h3>";
}

echo "<br><a href='dashboard.php' style='display:inline-block; color:#000; background:#d4af37; text-decoration:none; font-weight:bold; padding:10px 25px; border-radius:15px; margin-top:20px;'>العودة للرئيسية</a>";
echo "</body>";
?>