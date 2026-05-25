<?php 
include 'config.php'; 
include 'header.php'; 

// جلب الإحصائيات
$total_subs = mysqli_fetch_assoc(mysqli_query($conn, "SELECT COUNT(*) as count FROM subscribers"))['count'];
$expired_subs = mysqli_fetch_assoc(mysqli_query($conn, "SELECT COUNT(*) as count FROM subscribers WHERE expiry_date <= CURDATE()"))['count'];
$active_subs = mysqli_fetch_assoc(mysqli_query($conn, "SELECT COUNT(*) as count FROM subscribers WHERE expiry_date > CURDATE()"))['count'];
$total_debt = mysqli_fetch_assoc(mysqli_query($conn, "SELECT SUM(remaining_debt) as total FROM subscribers"))['total'];
?>

<style>
    body { background-color: #000; color: #fff; font-family: 'Tajawal', sans-serif; direction: rtl; }
    .main-wrapper { padding: 15px; max-width: 800px; margin: auto; }

    /* أزرار التنقل الرئيسية فوق */
    .top-nav {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 15px;
        margin-bottom: 30px;
    }
    .nav-btn {
        background: #d4af37;
        color: #000;
        text-align: center;
        padding: 20px;
        border-radius: 20px;
        text-decoration: none;
        font-size: 24px;
        font-weight: 900;
        box-shadow: 0 4px 15px rgba(212, 175, 55, 0.3);
    }
    .nav-btn.secondary {
        background: #111;
        color: #d4af37;
        border: 2px solid #d4af37;
    }

    /* قسم الترحيب والخروج */
    .user-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 25px;
        padding: 0 10px;
    }
    .user-bar h2 { font-size: 28px; font-weight: 900; margin: 0; }
    .logout-link { color: #ef4444; text-decoration: none; font-size: 18px; font-weight: bold; }

    /* مربعات الإحصائيات بخط كبير جداً */
    .stats-container {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 15px;
        margin-bottom: 20px;
    }
    .card {
        background: #111;
        border: 1px solid #222;
        border-radius: 25px;
        padding: 30px 10px;
        text-align: center;
    }
    .val {
        display: block;
        font-size: 45px;
        font-weight: 900;
        line-height: 1;
        margin-bottom: 10px;
    }
    .lbl {
        color: #888;
        font-size: 18px;
        font-weight: bold;
    }

    /* مربع الديون المميز */
    .debt-box {
        background: linear-gradient(135deg, #450a0a, #111);
        border: 2px solid #ef4444;
        border-radius: 25px;
        padding: 30px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
    }
    .debt-box h3 { font-size: 22px; margin: 0; color: #ccc; }
    .debt-val { font-size: 35px; font-weight: 900; color: #ef4444; }

</style>

<div class="main-wrapper">
    
    <div class="top-nav">
        <a href="index.php" class="nav-btn">🏠 الملخص</a>
        <a href="manage_subscribers.php" class="nav-btn secondary">👥 المشتركين</a>
    </div>

    <div class="user-bar">
        <h2>أهلاً أمجد 👋</h2>
        <a href="logout.php" class="logout-link">تسجيل خروج</a>
    </div>

    <div class="stats-container">
        <div class="card">
            <span class="val"><?php echo $total_subs; ?></span>
            <span class="lbl">المشتركين</span>
        </div>
        <div class="card">
            <span class="val" style="color: #22c55e;"><?php echo $active_subs; ?></span>
            <span class="lbl">الفعالين</span>
        </div>
        <div class="card">
            <span class="val" style="color: #ef4444;"><?php echo $expired_subs; ?></span>
            <span class="lbl">المنتهين</span>
        </div>
        <div class="card">
            <span class="val" style="color: #d4af37;"><?php echo date('d'); ?></span>
            <span class="lbl">يوم/شهر</span>
        </div>
    </div>

    <div class="debt-box">
        <div>
            <h3>إجمالي الديون</h3>
            <div class="debt-val"><?php echo number_format($total_debt); ?> <small style="font-size: 14px;">ل.س</small></div>
        </div>
        <i class="fas fa-hand-holding-usd" style="font-size: 40px; color: #ef4444; opacity: 0.5;"></i>
    </div>

</div>

<?php include 'footer.php'; ?>