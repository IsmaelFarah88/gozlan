<?php
include 'config.php';
$id = $_GET['id'];
$res = mysqli_query($conn, "SELECT * FROM subscribers WHERE id = '$id'");
$user = mysqli_fetch_assoc($res);
?>
<!DOCTYPE html>
<html dir="rtl">
<head>
    <title>وصل قبض - غزلان نت</title>
    <style>
        body { font-family: Arial; padding: 20px; text-align: center; }
        .receipt { border: 2px solid #000; padding: 20px; width: 300px; margin: auto; }
        .line { border-bottom: 1px dashed #000; margin: 10px 0; }
    </style>
</head>
<body onload="window.print()">
    <div class="receipt">
        <h2>🦌 غزلان نت</h2>
        <p>إيصال تجديد اشتراك</p>
        <div class="line"></div>
        <p>الاسم: <b><?php echo $user['fullname']; ?></b></p>
        <p>الباقة: <b><?php echo $user['plan_name']; ?></b></p>
        <p>تاريخ الانتهاء: <b><?php echo $user['expiry_date']; ?></b></p>
        <div class="line"></div>
        <p>شكراً لثقتكم بنا</p>
    </div>
</body>
</html>