<?php
session_start();
include 'config.php';

if (isset($_GET['id']) && isset($_SESSION['admin'])) {
    $id = mysqli_real_escape_string($conn, $_GET['id']);
    $res = mysqli_query($conn, "SELECT * FROM subscribers WHERE id = '$id'");
    $user = mysqli_fetch_assoc($res);
    
    $current_expiry = $user['expiry_date'];
    $new_expiry = date('Y-m-d', strtotime($current_expiry . ' +1 month'));

    mysqli_query($conn, "UPDATE subscribers SET expiry_date = '$new_expiry' WHERE id = '$id'");

    $msg = "*شكراً لثقتكم بغزلان نت* 🦌%0Aتم تجديد اشتراك: *" . $user['fullname'] . "*%0Aالانتهاء الجديد: *" . $new_expiry . "*";
    $wa_url = "https://wa.me/" . $user['phone'] . "?text=" . $msg;

    echo "<script>window.open('$wa_url', '_blank'); window.location.href = 'manage_subscribers.php';</script>";
}
?>