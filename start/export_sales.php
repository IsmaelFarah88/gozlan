<?php
include_once('config.php');

// تحديد التاريخ المطلوب تصديره (إذا مافي تاريخ بياخد اليوم)
$target_date = isset($_GET['date']) ? mysqli_real_escape_string($conn, $_GET['date']) : date('Y-m-d');

// إعدادات المتصفح ليتم تحميل الملف كـ Excel (CSV)
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename=Ghuzlan_Net_Sales_'.$target_date.'.csv');

// فتح "مجرى" الكتابة
$output = fopen('php://output', 'w');

// إضافة سطر ترميز لضمان ظهور اللغة العربية بشكل صحيح في Excel
fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF));

// عناوين الأعمدة في ملف الإكسل
fputcsv($output, array('المشترك', 'اسم المستخدم', 'الباقة', 'المبلغ المقبوض', 'الدين المتبقي', 'التاريخ'));

// جلب البيانات من القاعدة لهذا التاريخ
$query = "SELECT subscriber_name, username, plan_name, amount_paid, remaining_debt, renewal_date FROM sales_log WHERE renewal_date = '$target_date' ORDER BY id DESC";
$rows = mysqli_query($conn, $query);

while ($row = mysqli_fetch_assoc($rows)) {
    fputcsv($output, $row);
}

fclose($output);
exit;
?>