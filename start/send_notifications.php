<?php
require_once 'config.php'; // التأكد من وجود الاتصال والقاعدة

// جلب المشتركين الذين ينتهي اشتراكهم خلال 48 ساعة
$query = "SELECT * FROM subscribers WHERE expiry_date <= DATE_ADD(CURDATE(), INTERVAL 2 DAY) AND status = 'active'";
$result = mysqli_query($conn, $query);

while ($row = mysqli_fetch_assoc($result)) {
    $phone = $row['phone'];
    $name  = $row['fullname'];
    $date  = $row['expiry_date'];

    // تنسيق الرسالة (بناءً على طلبك السابق لاسم المشترك)
    $message = "عزيزي المشترك $name، يرجى العلم أن اشتراكك في غزلان نت سينتهي بتاريخ $date. يرجى التجديد لضمان استمرار الخدمة.";

    // هنا نضع كود الإرسال عبر الـ API الخاص بك (WhatsApp أو SMS)
    // بما أن الأرقام تبدأ بـ 963
    echo "جاري الإرسال إلى: $name ($phone)... <br>";
    
    // مثال بسيط للربط مع API إرسال (يمكننا تعديله حسب مزود الخدمة عندك)
    // send_sms($phone, $message); 
}

echo "✅ تم فحص جميع الاشتراكات.";
?>