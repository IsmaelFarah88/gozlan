<?php
// إجبار المتصفح على استخدام ترميز UTF-8 لضمان ظهور الإيموجي واللغة العربية
header('Content-Type: text/html; charset=utf-8');

include_once('config.php');
include_once('header.php');

// 1. جلب بيانات المشترك من قاعدة البيانات
if (isset($_GET['id'])) {
    $user_id = mysqli_real_escape_string($conn, $_GET['id']);
    // جلب كل البيانات بما فيها fullname و phone
    $res = mysqli_query($conn, "SELECT * FROM subscribers WHERE id = '$user_id'");
    $user = mysqli_fetch_assoc($res);
    
    if (!$user) { 
        echo "<div style='color:red; text-align:center; padding:20px;'>❌ المشترك غير موجود!</div>";
        exit;
    }
}

// 2. معالجة عملية التجديد عند الضغط على الزر
if (isset($_POST['submit_renew'])) {
    $amount_paid = mysqli_real_escape_string($conn, $_POST['amount_paid']);
    $plan_price  = mysqli_real_escape_string($conn, $_POST['plan_price']);
    $remaining   = $plan_price - $amount_paid;
    $new_expiry  = date('Y-m-d', strtotime('+30 days'));
    $today       = date('Y-m-d');
    
    // أ- تحديث تاريخ الانتهاء في قاعدة البيانات
    mysqli_query($conn, "UPDATE subscribers SET expiry_date = '$new_expiry', status = 'active' WHERE id = '$user_id'");

    // ب- تسجيل العملية في جدول المبيعات (sales_log) مع كافة الحقول المطلوبة
    $log_sql = "INSERT INTO sales_log 
                (subscriber_id, username, subscriber_name, plan_name, plan_price, amount_paid, remaining_debt, renewal_date, price) 
                VALUES 
                ('$user_id', '{$user['username']}', '{$user['fullname']}', '{$user['plan_name']}', '$plan_price', '$amount_paid', '$remaining', '$today', '$plan_price')";
    
    if (mysqli_query($conn, $log_sql)) {
        $success = true;
    }
}
?>

<div style="background: #121212; padding: 30px; border-radius: 20px; border: 1px solid #c5a059; max-width: 500px; margin: 40px auto; font-family: 'Cairo', sans-serif; color: white; direction: rtl; text-align: right; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
    
    <?php if (isset($success)): ?>
        <div style="text-align: center; padding: 20px; background: rgba(0, 255, 136, 0.1); border-radius: 15px; border: 1px solid #00ff88; margin-bottom: 25px;">
            <h2 style="color: #00ff88; margin-top:0;">✅ تم التجديد بنجاح!</h2>
            
            <?php
            // تجهيز رسالة الواتساب الاحترافية (قوية ومختصرة)
            $msg  = "🦌 *GZLAN NET | غزلان نت* 🦌\n\n";
            $msg .= "تم تجديد اشتراكك بنجاح ✅\n";
            $msg .= "👤 الاسم: *" . $user['fullname'] . "*\n";
            $msg .= "💰 المبلغ: *" . $amount_paid . " ل.س*\n";
            $msg .= "📅 ينتهي: *" . $new_expiry . "*\n";
            
            if($remaining > 0) {
                $msg .= "⚠️ المتبقي (دين): *" . $remaining . " ل.س*\n";
            }
            
            $msg .= "\nشكراً لثقتك بنا.. إبحاراً ممتعاً! 🚀";
            
            // تنظيف رقم الهاتف وربطه بتطبيق الويندوز
            $clean_phone = preg_replace('/[^0-9]/', '', $user['phone']);
            $wa_app_link = "whatsapp://send?phone=" . $clean_phone . "&text=" . rawurlencode($msg);
            ?>

            <p style="color:#eee; margin-bottom:15px;">المشترك: <b><?php echo $user['fullname']; ?></b></p>
            
            <a href="<?php echo $wa_app_link; ?>" style="display: block; background: #25D366; color: white; padding: 18px; border-radius: 12px; text-decoration: none; font-weight: 900; font-size: 19px; margin-top: 15px; box-shadow: 0 4px 15px rgba(37,211,102,0.4);">
                إرسال الرسالة للمشترك 👤📲
            </a>
        </div>
    <?php endif; ?>

    <h3 style="text-align: center; color: #c5a059; margin-bottom: 25px; font-weight: 900;">تجديد اشتراك غزلان نت 🦌</h3>
    
    <form method="POST">
        <div style="margin-bottom: 20px;">
            <label style="display:block; margin-bottom:8px; color:#aaa;">سعر الباقة (ل.س):</label>
            <input type="number" name="plan_price" value="<?php echo $user['price']; ?>" style="width: 100%; padding: 12px; border-radius: 10px; border: 1px solid #333; background: #1a1a1a; color: white; box-sizing: border-box; font-size: 16px;">
        </div>

        <div style="margin-bottom: 25px;">
            <label style="display:block; margin-bottom:8px; color:#c5a059; font-weight: bold;">المبلغ المستلم (💰):</label>
            <input type="number" name="amount_paid" autofocus placeholder="أدخل المبلغ المستلم" style="width: 100%; padding: 15px; border-radius: 12px; border: 2px solid #c5a059; background: #1a1a1a; color: white; box-sizing: border-box; font-size: 18px; font-weight: bold;" required>
        </div>

        <button type="submit" name="submit_renew" style="width: 100%; padding: 15px; background: linear-gradient(45deg, #c5a059, #b08d4a); border: none; border-radius: 12px; color: black; font-weight: 900; font-size: 20px; cursor: pointer;">
            تأكيد وحفظ البيانات 🦌
        </button>
    </form>

    <div style="text-align: center; margin-top: 25px;">
        <a href="index.php" style="color: #888; text-decoration: none; font-size: 14px;">🔙 إلغاء والعودة للرئيسية</a>
    </div>
</div>

<?php include_once('footer.php'); ?>