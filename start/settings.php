<?php 
include 'header.php'; 

// تحديث الإعدادات عند الضغط على حفظ
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $phone = mysqli_real_escape_string($conn, $_POST['admin_phone']);
    $p2 = (int)$_POST['p2'];
    $p4 = (int)$_POST['p4'];
    $p6 = (int)$_POST['p6'];
    $p8 = (int)$_POST['p8'];
    $p16 = (int)$_POST['p16'];
    $p24 = (int)$_POST['p24'];

    $update = "UPDATE settings SET 
               admin_phone='$phone', 
               plan_2m_price='$p2', 
               plan_4m_price='$p4', 
               plan_6m_price='$p6', 
               plan_8m_price='$p8',
               plan_16m_price='$p16',
               plan_24m_price='$p24' 
               WHERE id=1";
               
    if (mysqli_query($conn, $update)) {
        echo "<script>alert('تم حفظ الإعدادات وتحديث الأسعار بنجاح! 🚀'); window.location.href='settings.php';</script>";
    } else {
        echo "خطأ في التحديث: " . mysqli_error($conn);
    }
}

// جلب الإعدادات الحالية من القاعدة
$res = mysqli_query($conn, "SELECT * FROM settings WHERE id=1");
$set = mysqli_fetch_assoc($res);
?>

<div style="max-width: 900px; margin: auto; background: white; padding: 40px; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
    <h1 style="text-align: center; color: #2c3e50; font-size: 40px; margin-bottom: 10px;">⚙️ إعدادات غزلان نت</h1>
    <p style="text-align: center; color: #777; margin-bottom: 30px;">تحكم بالرقم الظاهر في الوصل والواتساب وأسعار الباقات</p>
    
    <form method="POST">
        <div style="margin-bottom: 30px; background: #f8f9fa; padding: 20px; border-radius: 15px;">
            <label style="font-size: 20px; font-weight: bold; display: block; margin-bottom: 10px;"><i class="fas fa-phone-alt"></i> رقم هاتف الإدارة (للاستفسار):</label>
            <input type="text" name="admin_phone" value="<?php echo $set['admin_phone']; ?>" style="width: 100%; padding: 15px; font-size: 20px; border-radius: 10px; border: 2px solid #3498db; text-align: center;">
        </div>

        <h3 style="color: #2c3e50; border-bottom: 3px solid #eee; padding-bottom: 10px; margin-bottom: 20px;"><i class="fas fa-tags"></i> تسعير الباقات (ليرة سورية)</h3>
        
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
            <div style="padding: 15px; border: 1px solid #eee; border-radius: 10px;">
                <label>سعر باقة 2 ميجا:</label>
                <input type="number" name="p2" value="<?php echo $set['plan_2m_price']; ?>" style="width: 100%; padding: 10px; margin-top:5px; border-radius:5px; border:1px solid #ddd;">
            </div>
            <div style="padding: 15px; border: 1px solid #eee; border-radius: 10px;">
                <label>سعر باقة 4 ميجا:</label>
                <input type="number" name="p4" value="<?php echo $set['plan_4m_price']; ?>" style="width: 100%; padding: 10px; margin-top:5px; border-radius:5px; border:1px solid #ddd;">
            </div>
            <div style="padding: 15px; border: 1px solid #eee; border-radius: 10px;">
                <label>سعر باقة 6 ميجا:</label>
                <input type="number" name="p6" value="<?php echo $set['plan_6m_price']; ?>" style="width: 100%; padding: 10px; margin-top:5px; border-radius:5px; border:1px solid #ddd;">
            </div>
            <div style="padding: 15px; border: 1px solid #eee; border-radius: 10px;">
                <label>سعر باقة 8 ميجا:</label>
                <input type="number" name="p8" value="<?php echo $set['plan_8m_price']; ?>" style="width: 100%; padding: 10px; margin-top:5px; border-radius:5px; border:1px solid #ddd;">
            </div>
            <div style="padding: 15px; border: 2px solid #e74c3c; border-radius: 10px; background: #fff5f5;">
                <label style="color: #e74c3c; font-weight: bold;">باقة 16 ميجا 🔥:</label>
                <input type="number" name="p16" value="<?php echo $set['plan_16m_price']; ?>" style="width: 100%; padding: 10px; margin-top:5px; border-radius:5px; border:1px solid #e74c3c; font-weight: bold;">
            </div>
            <div style="padding: 15px; border: 2px solid #27ae60; border-radius: 10px; background: #f5fff8;">
                <label style="color: #27ae60; font-weight: bold;">باقة 24 ميجا 🚀:</label>
                <input type="number" name="p24" value="<?php echo $set['plan_24m_price']; ?>" style="width: 100%; padding: 10px; margin-top:5px; border-radius:5px; border:1px solid #27ae60; font-weight: bold;">
            </div>
        </div>

        <button type="submit" style="width: 100%; padding: 20px; background: #2c3e50; color: white; border: none; border-radius: 50px; font-size: 24px; font-weight: bold; margin-top: 40px; cursor: pointer; transition: 0.3s; box-shadow: 0 5px 15px rgba(0,0,0,0.2);">
            ✅ حفظ التعديلات السوبر
        </button>
    </form>
</div>

<?php include 'footer.php'; ?>