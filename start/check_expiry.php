<?php
include 'config.php';

// تاريخ اليوم + 3 أيام
$target_date = date('Y-m-d', strtotime('+3 days'));

// جلب المشتركين اللي رح يخلصوا بهذا التاريخ وما انبعتلهم تنبيه اليوم
$sql = "SELECT * FROM subscribers WHERE expiry_date = '$target_date' AND status = 'active'";
$res = mysqli_query($conn, $sql);

if (mysqli_num_rows($res) > 0) {
    while ($user = mysqli_fetch_assoc($res)) {
        $name = $user['fullname'];
        $phone = $user['phone'];
        $expiry = $user['expiry_date'];

        // نص الرسالة
        $msg = "تنبيه من شبكة غزلان نت 🚀\nعزيزي المشترك: $name\nنحيطك علماً أن اشتراكك سينتهي بتاريخ: $expiry\nيرجى التجديد لضمان استمرار الخدمة. شكراً لك!";
        
        // ملاحظة: الإرسال التلقائي "الصامت" للواتساب يحتاج خدمة API مدفوعة.
        // كحل مجاني: سنقوم بإظهار قائمة لك كل يوم لتضغط إرسال، أو نفتح الروابط.
        
        $wa_url = "https://web.whatsapp.com/send?phone=$phone&text=" . urlencode($msg);
        
        echo "<div style='padding:10px; border:1px solid #ccc; margin-bottom:10px;'>";
        echo "يجب مراسلة: $name ($phone) <br>";
        echo "<a href='$wa_url' target='_blank' style='background:green; color:white; padding:5px; text-decoration:none;'>إرسال تنبيه واتساب</a>";
        echo "</div>";
    }
} else {
    echo "لا يوجد مشتركون ينتهون بعد 3 أيام.";
}
?>