<?php
// 1. إعدادات اللغة والترميز
header('Content-Type: text/html; charset=utf-8');
include_once('config.php');
include_once('header.php');

// 2. جلب بيانات المشترك
if (isset($_GET['id'])) {
    $id = mysqli_real_escape_string($conn, $_GET['id']);
    $res = mysqli_query($conn, "SELECT * FROM subscribers WHERE id='$id'");
    $user = mysqli_fetch_assoc($res);
    
    if (!$user) { 
        die("<div style='color:white; text-align:center; padding:50px;'>❌ المشترك غير موجود!</div>"); 
    }
}

// 3. معالجة التحديث الشاملة
if (isset($_POST['update'])) {
    $fullname    = mysqli_real_escape_string($conn, $_POST['fullname']);
    $national_id = mysqli_real_escape_string($conn, $_POST['national_id']);
    $birth_date  = mysqli_real_escape_string($conn, $_POST['birth_date']);
    $price       = mysqli_real_escape_string($conn, $_POST['price']);
    $plan_name   = mysqli_real_escape_string($conn, $_POST['plan_name']);
    $expiry_date = mysqli_real_escape_string($conn, $_POST['expiry_date']); // الحقل الجديد
    $username    = $user['username'];

    // --- كود تثبيت المفتاح الدولي 963 ---
    $raw_phone = $_POST['phone'];
    $clean_phone = preg_replace('/[^0-9]/', '', $raw_phone); 

    if (substr($clean_phone, 0, 2) == "09") {
        $phone = "963" . substr($clean_phone, 1);
    } elseif (substr($clean_phone, 0, 3) == "963") {
        $phone = $clean_phone;
    } elseif (strlen($clean_phone) == 9 && substr($clean_phone, 0, 1) == "9") {
        $phone = "963" . $clean_phone;
    } else {
        $phone = $clean_phone;
    }

    // أ- تحديث قاعدة البيانات (أضفنا expiry_date هنا)
    $sql = "UPDATE subscribers SET 
            fullname='$fullname', 
            national_id='$national_id', 
            birth_date='$birth_date', 
            phone='$phone', 
            price='$price', 
            plan_name='$plan_name',
            expiry_date='$expiry_date'
            WHERE id='$id'";
    
    if (mysqli_query($conn, $sql)) {
        // ب- مزامنة الميكروتك (سرعة + كومنت)
        if ($API->connect($router_ip, $router_user, $router_pass)) {
            $API->comm("/ppp/secret/set", array(
                "numbers"  => $username,
                "profile"  => $plan_name,
                "comment"  => $fullname . " - ID:" . $national_id
            ));
            $API->disconnect();
            $success = "تم التحديث وتعديل التاريخ بنجاح ✅";
        } else {
            $warning = "تم الحفظ في القاعدة، ولكن تعذر الاتصال بالميكروتك ⚠️";
        }
        // تحديث البيانات المعروضة في الفورم
        $res = mysqli_query($conn, "SELECT * FROM subscribers WHERE id='$id'");
        $user = mysqli_fetch_assoc($res);
    }
}
?>

<div style="background: #121212; padding: 30px; border-radius: 25px; border: 1px solid #c5a059; max-width: 750px; margin: 40px auto; font-family: 'Cairo'; color: white; direction: rtl; text-align: right; box-shadow: 0 15px 40px rgba(0,0,0,0.6);">
    
    <h2 style="text-align: center; color: #c5a059; font-weight: 900;">🛠️ تعديل مشترك | غزلان net</h2>
    <p style="text-align: center; color: #888;">يوزر الميكروتك: <b style="color:#c5a059;"><?php echo $user['username']; ?></b></p>

    <?php if(isset($success)) echo "<div style='background:rgba(0,255,136,0.1); color:#00ff88; padding:12px; border-radius:10px; border:1px solid #00ff88; text-align:center; margin-bottom:20px;'>$success</div>"; ?>
    <?php if(isset($warning)) echo "<div style='background:rgba(255,193,7,0.1); color:#ffc107; padding:12px; border-radius:10px; border:1px solid #ffc107; text-align:center; margin-bottom:20px;'>$warning</div>"; ?>

    <form method="POST" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        
        <div style="grid-column: span 2; border-bottom: 1px solid #333; color: #c5a059; font-weight: bold;">👤 بيانات المشترك</div>
        
        <div>
            <label>الاسم الكامل:</label>
            <input type="text" name="fullname" value="<?php echo htmlspecialchars($user['fullname']); ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #333; background: #1a1a1a; color: white;" required>
        </div>

        <div>
            <label>الرقم الوطني:</label>
            <input type="text" name="national_id" value="<?php echo htmlspecialchars($user['national_id'] ?? ''); ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #333; background: #1a1a1a; color: white;">
        </div>

        <div>
            <label>رقم الهاتف:</label>
            <input type="text" name="phone" value="<?php echo $user['phone']; ?>" placeholder="مثال: 0966..." style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #333; background: #1a1a1a; color: white;" required>
        </div>

        <div>
            <label>تاريخ الميلاد:</label>
            <input type="date" name="birth_date" value="<?php echo $user['birth_date']; ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #333; background: #1a1a1a; color: white;">
        </div>

        <div style="grid-column: span 2; border-bottom: 1px solid #333; margin-top: 10px; color: #007bff; font-weight: bold;">⏳ التحكم في الاشتراك والوقت</div>

        <div>
            <label style="color: #007bff;">تاريخ الانتهاء 📅:</label>
            <input type="date" name="expiry_date" value="<?php echo $user['expiry_date']; ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 2px solid #007bff; background: #000; color: white; font-weight: bold;" required>
        </div>

        <div>
            <label>سعر الاشتراك (ل.س):</label>
            <input type="number" name="price" value="<?php echo $user['price']; ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #333; background: #1a1a1a; color: white;" required>
        </div>

        <div style="grid-column: span 2; border-bottom: 1px solid #333; margin-top: 10px; color: #c5a059; font-weight: bold;">📶 بيانات السرعة والربط</div>

        <div>
            <label>الباقة (السرعة):</label>
            <select name="plan_name" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #333; background: #1a1a1a; color: white;">
                <?php 
                $plans = ['2M', '4M', '6M', '8M', '16M', '24M'];
                foreach($plans as $p) {
                    $sel = ($user['plan_name'] == $p) ? 'selected' : '';
                    echo "<option value='$p' $sel>$p Mega</option>";
                }
                ?>
            </select>
        </div>

        <div>
            <label style="color:#555;">باسورد الميكروتك (للقراءة):</label>
            <input type="text" value="<?php echo htmlspecialchars($user['mikrotik_password'] ?? '********'); ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #222; background: #0a0a0a; color: #555;" readonly>
        </div>

        <div style="grid-column: span 2; margin-top: 20px;">
            <button type="submit" name="update" style="width: 100%; padding: 15px; background: linear-gradient(45deg, #c5a059, #b08d4a); border: none; border-radius: 12px; color: black; font-weight: 900; font-size: 18px; cursor: pointer;">
                 حفظ كافة التعديلات وتحديث الوقت 🦌
            </button>
        </div>
    </form>
    
    <div style="text-align: center; margin-top: 20px;">
        <a href="index.php" style="color: #666; text-decoration: none; font-size: 14px;">🔙 العودة للرئيسية</a>
    </div>
</div>

<?php include_once('footer.php'); ?>