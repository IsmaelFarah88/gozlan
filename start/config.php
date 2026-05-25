<?php
$db_host = "localhost";
$db_user = "root";
$db_pass = ""; 
$db_name = "isp_manager"; // قمنا بتغيير الاسم هنا ليتطابق مع قاعدتك

$conn = mysqli_connect($db_host, $db_user, $db_pass, $db_name);

if (!$conn) {
    die("فشل الاتصال: " . mysqli_connect_error());
}

// لضمان ظهور الأسماء العربية بشكل صحيح
mysqli_set_charset($conn, "utf8mb4");
?>