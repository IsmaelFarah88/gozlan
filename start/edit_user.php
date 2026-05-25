<?php 
include 'header.php'; 

// 1. جلب بيانات المشترك الحالية
if (isset($_GET['id'])) {
    $id = mysqli_real_escape_string($conn, $_GET['id']);
    $res = mysqli_query($conn, "SELECT * FROM subscribers WHERE id = '$id'");
    $user = mysqli_fetch_assoc($res);
    if (!$user) { die("المشترك غير موجود!"); }
}

// 2. عملية التحديث عند الضغط على حفظ
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $fullname = mysqli_real_escape_string($conn, $_POST['fullname']);
    $phone = mysqli_real_escape_string($conn, $_POST['phone']);
    $expiry = $_POST['expiry_date'];
    $plan_data = explode('|', $_POST['plan']);
    $plan_name = $plan_data[0];
    $price = $plan_data[1];

    $update = "UPDATE subscribers SET 
               fullname='$fullname', 
               phone='$phone', 
               expiry_date='$expiry', 
               plan_name='$plan_name', 
               price='$price' 
               WHERE id='$id'";

    if (mysqli_query($conn, $update)) {
        echo "<script>alert('تم تحديث بيانات " . $fullname . " بنجاح! ✅'); window.location.href='manage_subscribers.php';</script>";
    }
}

// جلب الأسعار من الإعدادات للقائمة المنسدلة
$set_res = mysqli_query($conn, "SELECT * FROM settings WHERE id=1");
$set = mysqli_fetch_assoc($set_res);
?>

<div style="max-width: 700px; margin: auto; background: white; padding: 35px; border-radius: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
    <h2 style="text-align: center; color: #2c3e50;"><i class="fas fa-user-edit"></i> تعديل بيانات: <?php echo $user['username']; ?></h2>
    <hr style="margin-bottom: 25px; border: 1px solid #eee;">

    <form method="POST">
        <div style="margin-bottom: 15px;">
            <label style="font-weight:bold;">الاسم الكامل (للمشترك):</label>
            <input type="text" name="fullname" value="<?php echo $user['fullname']; ?>" required style="width:100%; padding:12px; border-radius:8px; border:1px solid #ddd; font-size:16px;">
        </div>

        <div style="margin-bottom: 15px;">
            <label style="font-weight:bold;">رقم الهاتف (للواتساب):</label>
            <input type="text" name="phone" value="<?php echo $user['phone']; ?>" required style="width:100%; padding:12px; border-radius:8px; border:1px solid #ddd; font-size:16px;">
        </div>

        <div style="margin-bottom: 15px;">
            <label style="font-weight:bold; color: #e74c3c;">تاريخ انتهاء الاشتراك (تعديل يدوي):</label>
            <input type="date" name="expiry_date" value="<?php echo $user['expiry_date']; ?>" required style="width:100%; padding:12px; border-radius:8px; border:2px solid #e74c3c; font-size:16px; font-weight:bold;">
        </div>

        <div style="margin-bottom: 15px;">
            <label style="font-weight:bold;">الباقة والسعر:</label>
            <select name="plan" required style="width:100%; padding:12px; border-radius:8px; border:1px solid #ddd; font-size:16px;">
                <option value="2M|<?php echo $set['plan_2m_price']; ?>" <?php if($user['plan_name']=='2M') echo 'selected'; ?>>2 ميجا - <?php echo $set['plan_2m_price']; ?> ل.س</option>
                <option value="4M|<?php echo $set['plan_4m_price']; ?>" <?php if($user['plan_name']=='4M') echo 'selected'; ?>>4 ميجا - <?php echo $set['plan_4m_price']; ?> ل.س</option>
                <option value="8M|<?php echo $set['plan_8m_price']; ?>" <?php if($user['plan_name']=='8M') echo 'selected'; ?>>8 ميجا - <?php echo $set['plan_8m_price']; ?> ل.س</option>
                <option value="16M|<?php echo $set['plan_16m_price']; ?>" <?php if($user['plan_name']=='16M') echo 'selected'; ?>>16 ميجا - <?php echo $set['plan_16m_price']; ?> ل.س</option>
                <option value="24M|<?php echo $set['plan_24m_price']; ?>" <?php if($user['plan_name']=='24M') echo 'selected'; ?>>24 ميجا - <?php echo $set['plan_24m_price']; ?> ل.س</option>
            </select>
        </div>

        <button type="submit" style="width: 100%; padding: 18px; background: #3498db; color: white; border: none; border-radius: 50px; font-size: 20px; font-weight: bold; cursor: pointer; margin-top: 20px;">
            💾 حفظ التعديلات
        </button>
        
        <a href="manage_subscribers.php" style="display:block; text-align:center; margin-top:15px; color:#777; text-decoration:none;">إلغاء والعودة</a>
    </form>
</div>

<?php include 'footer.php'; ?>