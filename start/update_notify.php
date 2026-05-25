<?php
ob_start(); 
include 'config.php';

if (isset($_GET['id']) && isset($_GET['phone'])) {
    $id    = intval($_GET['id']);
    $phone = $_GET['phone'];
    $text  = $_GET['text'];
    $today = date('Y-m-d');

    // تحديث قاعدة البيانات
    mysqli_query($conn, "UPDATE subscribers SET last_notified = '$today' WHERE id = $id");

    // رابط الواتساب
    $wa_url = "https://web.whatsapp.com/send?phone=$phone&text=$text";
    
    // التوجيه المباشر
    header("Location: $wa_url");
    exit;
} else {
    header("Location: index.php");
    exit;
}