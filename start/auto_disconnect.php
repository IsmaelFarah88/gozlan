<?php
include 'config.php';
require 'routeros_api.class.php';

$today = date('Y-m-d');
// جلب المشتركين المنتهين والذين ما زالوا "نشطين"
$result = mysqli_query($conn, "SELECT * FROM subscribers WHERE expiry_date <= '$today' AND status = 'active'");

$api = new RouterosAPI();
if ($api->connect($mt_ip, $mt_user, $mt_pass)) {
    while ($row = mysqli_fetch_assoc($result)) {
        // تعطيل الحساب في الميكروتك
        $api->comm("/ppp/secret/disable", array(
            ".id" => $row['username']
        ));
        // تحديث الحالة في قاعدة البيانات
        mysqli_query($conn, "UPDATE subscribers SET status = 'expired' WHERE id = " . $row['id']);
    }
    $api->disconnect();
}
?>