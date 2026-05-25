<?php
include 'config.php';

$search = isset($_GET['q']) ? mysqli_real_escape_string($conn, $_GET['q']) : '';
$user_data = null;

if ($search) {
    $res = mysqli_query($conn, "SELECT * FROM subscribers WHERE username='$search' OR national_id='$search' OR phone='$search' LIMIT 1");
    $user_data = mysqli_fetch_assoc($res);
}
?>

<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>نظام الدفع والتجديد</title>
    <style>
        body { font-family: sans-serif; background: #f0f2f5; padding: 20px; text-align: center; }
        .billing-card { background: #fff; max-width: 500px; margin: auto; padding: 20px; border-radius: 15px; shadow: 0 4px 10px rgba(0,0,0,0.1); }
        input[type="text"] { padding: 12px; width: 70%; border: 2px solid #ddd; border-radius: 8px; margin-bottom: 10px; }
        .user-info { text-align: right; background: #f9f9f9; padding: 15px; border-radius: 10px; margin-top: 20px; border: 1px solid #eee; }
        .btn-pay { background: #27ae60; color: white; padding: 15px; width: 100%; border: none; border-radius: 8px; cursor: pointer; font-size: 18px; font-weight: bold; }
        .btn-pay:hover { background: #219150; }
        .label { font-weight: bold; color: #555; }
    </style>
</head>
<body>

<div class="billing-card">
    <h2>💰 تحصيل اشتراك وتجديد</h2>
    <form method="GET">
        <input type="text" name="q" placeholder="ادخل اليوزر، رقم الهاتف، أو الرقم الوطني" value="<?php echo $search; ?>">
        <button type="submit" style="padding:11px; border-radius:8px; cursor:pointer;">🔍 بحث</button>
    </form>

    <?php if ($user_data): ?>
        <div class="user-info">
            <p><span class="label">الاسم:</span> <?php echo $user_data['fullname']; ?></p>
            <p><span class="label">اليوزر:</span> <?php echo $user_data['username']; ?></p>
            <p><span class="label">الباقة الحالية:</span> <?php echo $user_data['plan_name']; ?></p>
            <p><span class="label">تاريخ الانتهاء الحالي:</span> <span style="color:red;"><?php echo $user_data['expiry_date']; ?></span></p>
            <p><span class="label">الرقم الوطني:</span> <?php echo $user_data['national_id']; ?></p>
            <hr>
            <p style="text-align:center; font-weight:bold;">المبلغ المطلوب: <?php echo $user_data['price']; ?> ل.س</p>
            
            <a href="renew.php?id=<?php echo $user_data['id']; ?>">
                <button class="btn-pay">دفع الآن وتمديد 30 يوم 💸</button>
            </a>
        </div>
    <?php elseif ($search): ?>
        <p style="color:red; margin-top:20px;">لم يتم العثور على هذا المشترك!</p>
    <?php endif; ?>
</div>

</body>
</html>