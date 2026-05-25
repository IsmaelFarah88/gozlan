<?php 
include 'config.php'; 
include 'header.php'; 

$message = "";

if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $fullname    = mysqli_real_escape_string($conn, $_POST['fullname']);
    $national_id = mysqli_real_escape_string($conn, $_POST['national_id']);
    $birth_date  = mysqli_real_escape_string($conn, $_POST['birth_date']);
    $username    = mysqli_real_escape_string($conn, $_POST['username']);
    $password    = mysqli_real_escape_string($conn, $_POST['password']);
    $phone       = mysqli_real_escape_string($conn, $_POST['phone']);
    $plan_name   = mysqli_real_escape_string($conn, $_POST['plan_name']); 
    $plan_price  = mysqli_real_escape_string($conn, $_POST['plan_price']);
    $expiry      = $_POST['expiry_date'];
    // إضافة الملاحظات هنا
    $notes       = mysqli_real_escape_string($conn, $_POST['notes']);

    $sql = "INSERT INTO subscribers (fullname, national_id, birth_date, username, password, phone, plan_name, expiry_date, plan_price, notes) 
            VALUES ('$fullname', '$national_id', '$birth_date', '$username', '$password', '$phone', '$plan_name', '$expiry', '$plan_price', '$notes')";

    if (mysqli_query($conn, $sql)) {
        $message = "<div class='alert alert-success' style='font-size:22px; border-radius:20px; text-align:center; background:#00ff88; color:black; font-weight:bold; border:none; padding:15px; margin-bottom:20px;'>✅ تم إضافة المشترك بنجاح في نظام غزلان نت!</div>";
    } else {
        $message = "<div class='alert alert-danger'>❌ خطأ في الإضافة: " . mysqli_error($conn) . "</div>";
    }
}
?>

<style>
    .form-container { 
        max-width: 900px; margin: 30px auto; 
        background: #111; padding: 40px; 
        border-radius: 30px; border: 1px solid #333;
        box-shadow: 0 15px 50px rgba(0,0,0,0.7);
    }
    .form-title { color: #c5a059; font-weight: 900; font-size: 38px; text-align: center; margin-bottom: 35px; text-transform: uppercase; letter-spacing: 2px; }
    .form-label { color: #aaa; font-size: 18px; font-weight: bold; margin-bottom: 8px; display: block; padding-right: 5px; }
    .form-control, .form-select { 
        background: #000; border: 2px solid #222; color: #fff; 
        border-radius: 15px; height: 55px; font-size: 18px; text-align: center; margin-bottom: 20px;
        transition: 0.3s;
    }
    .form-control:focus, .form-select:focus { border-color: #c5a059; box-shadow: 0 0 10px rgba(197, 160, 89, 0.2); background: #050505; outline: none; }
    .section-head { color: #c5a059; font-size: 20px; font-weight: bold; border-right: 4px solid #c5a059; margin-bottom: 25px; padding-right: 15px; margin-top: 10px; }
    .btn-save { 
        width: 100%; height: 70px; border-radius: 20px; 
        background: linear-gradient(135deg, #c5a059, #8c6d31); 
        color: #000; font-weight: 900; font-size: 24px; border: none; cursor: pointer; margin-top: 10px;
        box-shadow: 0 5px 20px rgba(197, 160, 89, 0.3); transition: 0.3s;
    }
    .btn-save:hover { transform: translateY(-3px); box-shadow: 0 8px 25px rgba(197, 160, 89, 0.5); }
    textarea.form-control { height: auto; text-align: right; padding: 15px; }
</style>

<div class="form-container" style="direction: rtl;">
    <h2 class="form-title">إضافة مشترك جديد 🦌</h2>
    <?php echo $message; ?>
    
    <form method="POST">
        <div class="section-head">👤 البيانات الشخصية</div>
        <div class="row">
            <div class="col-md-12">
                <label class="form-label">الاسم الكامل للمشترك</label>
                <input type="text" name="fullname" class="form-control" placeholder="أدخل الاسم الثلاثي" required>
            </div>
            <div class="col-md-6">
                <label class="form-label">الرقم الوطني / الهوية</label>
                <input type="text" name="national_id" class="form-control" placeholder="010xxxxxxx">
            </div>
            <div class="col-md-6">
                <label class="form-label">تاريخ الميلاد</label>
                <input type="date" name="birth_date" class="form-control">
            </div>
        </div>

        <div class="section-head">🌐 بيانات السيرفر (MikroTik)</div>
        <div class="row">
            <div class="col-md-6">
                <label class="form-label">اليوزر (Username)</label>
                <input type="text" name="username" class="form-control" placeholder="User ID" required>
            </div>
            <div class="col-md-6">
                <label class="form-label">كلمة المرور (Password)</label>
                <input type="text" name="password" class="form-control" placeholder="Password" required>
            </div>
            <div class="col-md-6">
                <label class="form-label">الباقة السرعة</label>
                <select id="planSelect" name="plan_name" class="form-select" onchange="updatePrice()" required>
                    <option value="">-- اختر السرعة --</option>
                    <option value="2M" data-price="9000">2 Mbps</option>
                    <option value="4M" data-price="15000">4 Mbps</option>
                    <option value="6M" data-price="18000">6 Mbps</option>
                    <option value="8M" data-price="21000">8 Mbps</option>
                    <option value="16M" data-price="36000">16 Mbps</option>
                    <option value="24M" data-price="50000">24 Mbps</option>
                </select>
            </div>
            <div class="col-md-6">
                <label class="form-label">تكلفة الاشتراك (ل.س)</label>
                <input type="number" id="planPrice" name="plan_price" class="form-control" readonly placeholder="السعر تلقائي">
            </div>
        </div>

        <div class="section-head">📞 التواصل والإدارة</div>
        <div class="row">
            <div class="col-md-6">
                <label class="form-label">رقم هاتف (واتساب)</label>
                <input type="text" name="phone" class="form-control" placeholder="09xxxxxxxx">
            </div>
            <div class="col-md-6">
                <label class="form-label">تاريخ انتهاء الاشتراك</label>
                <input type="date" name="expiry_date" class="form-control" value="<?php echo date('Y-m-d', strtotime('+30 days')); ?>">
            </div>
            <div class="col-md-12">
                <label class="form-label">📝 ملاحظات فنية حول المشترك</label>
                <textarea name="notes" class="form-control" rows="3" placeholder="اكتب هنا (مثلاً: مكان الراوتر، نوع السلك، مشاكل سابقة...)"></textarea>
            </div>
        </div>

        <button type="submit" class="btn-save">حفظ البيانات وتفعيل الحساب فوراً ✅</button>
        
        <div style="text-align: center; margin-top: 20px;">
            <a href="index.php" style="color: #666; text-decoration: none;">🔙 إلغاء والعودة للرئيسية</a>
        </div>
    </form>
</div>

<script>
function updatePrice() {
    var select = document.getElementById("planSelect");
    var price = select.options[select.selectedIndex].getAttribute("data-price");
    document.getElementById("planPrice").value = price ? price : "";
}
</script>

<?php include 'footer.php'; ?>