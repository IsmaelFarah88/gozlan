<?php
include 'config.php';

if (isset($_GET['id'])) {
    $id = mysqli_real_escape_string($conn, $_GET['id']);
    
    // تنفيذ استعلام الحذف
    $sql = "DELETE FROM subscribers WHERE id = '$id'";
    
    if (mysqli_query($conn, $sql)) {
        // العودة لصفحة إدارة المشتركين بعد الحذف
        header("Location: manage_subscribers.php?msg=success_deleted");
        exit();
    } else {
        echo "❌ خطأ برمي أثناء الحذف: " . mysqli_error($conn);
    }
} else {
    header("Location: manage_subscribers.php");
    exit();
}
?>