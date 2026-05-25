<?php 
include 'config.php'; 
include 'header.php'; 

// التحقق من وجود ID المشترك
if (!isset($_GET['id'])) {
    die("<div style='text-align:center; padding:50px;'>⚠️ خطأ: لم يتم تحديد مشترك!</div>");
}

$id = intval($_GET['id']);
$sql = "SELECT * FROM subscribers WHERE id = $id LIMIT 1";
$result = mysqli_query($conn, $sql);
$user = mysqli_fetch_assoc($result);

if (!$user) {
    die("<div style='text-align:center; padding:50px;'>❌ المشترك غير موجود في قاعدة البيانات.</div>");
}

// حساب حالة الاشتراك برمجياً
$today = strtotime(date('Y-m-d'));
$expiry = strtotime($user['expiry_date']);
$days_left = ceil(($expiry - $today) / 86400);

$status_label = ($days_left < 0) ? "منتهي ❌" : "نشط ✅";
$status_color = ($days_left < 0) ? "#ef4444" : "#10b981";
?>

<style>
    body { background-color: #f8fafc; font-family: 'Tajawal', sans-serif; }
    .view-container { max-width: 700px; margin: 40px auto; padding: 20px; }
    
    /* رأس الصفحة */
    .profile-header {
        background: #111;
        color: #fff;
        padding: 40px 30px;
        border-radius: 30px 30px 0 0;
        text-align: center;
        border-bottom: 5px solid #d4af37;
    }
    .profile-header h1 { font-weight: 900; margin: 0; font-size: 35px; color: #d4af37; }
    .status-badge {
        display: inline-block;
        padding: 8px 20px;
        border-radius: 50px;
        background: <?php echo $status_color; ?>;
        color: white;
        font-weight: bold;
        margin-top: 15px;
    }

    /* جسم المعلومات */
    .info-body {
        background: white;
        padding: 30px;
        border-radius: 0 0 30px 30px;
        box-shadow: 0 15px 35px rgba(0,0,0,0.05);
    }
    .info-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 18px 0;
        border-bottom: 1px solid #f1f5f9;
    }
    .info-row:last-child { border: none; }
    .info-label { color: #64748b; font-size: 18px; font-weight: bold; }
    .info-value { color: #1e293b; font-size: 20px; font-weight: 900; }

    /* أزرار سريعة */
    .btn-group {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 15px;
        margin-top: 30px;
    }
    .btn-custom {
        padding: 15px;
        border-radius: 15px;
        text-align: center;
        text-decoration: none;
        font-weight: bold;
        transition: 0.3s;
    }
    .btn-back { background: #e2e8f0; color: #475569; }
    .btn-edit { background: #d4af37; color: #000; }
    .btn-back:hover { background: #cbd5e1; }
</style>

<div class="view-container">
    <div class="profile-header">
        <div style="font-size: 50px; margin-bottom: 10px;">👤</div>
        <h1><?php echo $user['fullname']; ?></h1>
        <div class="status-badge"><?php echo $status_label; ?></div>
    </div>

    <div class="info-body">
        <div class="info-row">
            <span class="info-label">📱 رقم الهاتف</span>
            <span class="info-value" style="color: #25d366;"><?php echo $user['phone']; ?></span>
        </div>

        <div class="info-row">
            <span class="info-label">🆔 اسم المستخدم (User)</span>
            <span class="info-value" style="font-family: monospace; background: #f8fafc; padding: 5px 10px;"><?php echo $user['username']; ?></span>
        </div>

        <div class="info-row">
            <span class="info-label">🔑 كلمة المرور</span>
            <span class="info-value" style="font-family: monospace;"><?php echo $user['password']; ?></span>
        </div>

        <div class="info-row">
            <span class="info-label">🚀 باقة الاشتراك</span>
            <span class="info-value"><?php echo $user['plan_name']; ?> ميغابت</span>
        </div>

        <div class="info-row">
            <span class="info-label">📅 تاريخ الانتهاء</span>
            <span class="info-value" style="color: <?php echo $status_color; ?>;"><?php echo $user['expiry_date']; ?></span>
        </div>

        <div class="info-row">
            <span class="info-label">⏳ الأيام المتبقية</span>
            <span class="info-value">
                <?php 
                if ($days_left < 0) echo "<span style='color:red;'>منتهي منذ " . abs($days_left) . " يوم</span>";
                else echo $days_left . " يوم";
                ?>
            </span>
        </div>

        <div class="btn-group">
            <a href="manage_subscribers.php" class="btn-custom btn-back">⬅ عودة للقائمة</a>
            <a href="edit_subscriber.php?id=<?php echo $user['id']; ?>" class="btn-custom btn-edit">📝 تعديل البيانات</a>
        </div>
    </div>
</div>

<?php include 'footer.php'; ?>