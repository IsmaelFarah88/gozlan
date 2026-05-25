<?php
/**
 * نظام إدارة غزلان نت - الإصدار الاحترافي المعدل
 * المبرمج: أمجد - إدارة الشبكة
 */

// 1. استدعاء مكتبة الـ API (يجب أن يكون ملف routeros_api.class.php موجوداً بنفس المجلد)
require_once('routeros_api.class.php');
$API = new RouterosAPI();

// 2. بيانات السيرفر الخاصة بك
$router_ip   = "192.168.1.30"; 
$router_user = "admin";
$router_pass = "123456";

$total_active = 0;
$server_status = "جاري الاتصال..";

// 3. الاتصال وجلب الأرقام الحقيقية
if ($API->connect($router_ip, $router_user, $router_pass)) {
    // جلب عدد جلسات الـ PPPoE النشطة
    $pppoe_count = $API->comm("/interface/pppoe-server/active-print", array("count-only" => ""));
    
    // جلب عدد جلسات الهوتسبوت النشطة
    $hotspot_count = $API->comm("/ip/hotspot/active/print", array("count-only" => ""));
    
    // المجموع الصحيح (تأكدنا من تطابق الأسماء هنا)
    $total_active = (int)$pppoe_count + (int)$hotspot_count;
    
    $server_status = "متصل";
    $API->disconnect();
} else {
    $total_active = "0";
    $server_status = "فشل الاتصال";
}
?>

<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>إدارة غزلان نت 🦌</title>
    
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">

    <style>
        :root { --gold: #d4af37; --dark: #0c0c0c; }
        body { background-color: var(--dark); color: #eee; font-family: 'Cairo', sans-serif; direction: rtl; margin:0; }

        .main-header {
            background: #000;
            border-bottom: 3px solid var(--gold);
            padding: 25px 0;
            position: sticky; top: 0; z-index: 1000;
            box-shadow: 0 10px 40px rgba(0,0,0,0.8);
            overflow: hidden;
            perspective: 1200px;
        }

        /* حاوية التوزيع (يمين - شعار - يسار) مع حركة 3D */
        .corporate-row {
            display: flex;
            align-items: center;
            justify-content: space-around;
            margin-bottom: 20px;
            animation: move-and-flip 8s infinite ease-in-out;
            transform-style: preserve-3d;
        }

        .info-card {
            text-align: center;
            background: rgba(212, 175, 55, 0.05);
            padding: 10px 20px;
            border-radius: 15px;
            border: 1px solid rgba(212, 175, 55, 0.1);
            min-width: 150px;
            backdrop-filter: blur(5px);
        }

        .info-card i { font-size: 22px; color: var(--gold); margin-bottom: 5px; display: block; }
        .info-card span { font-size: 12px; color: #888; display: block; font-weight: bold; }
        .info-card b { font-size: 20px; color: #fff; text-shadow: 0 0 10px var(--gold); }

        .pulse {
            height: 10px; width: 10px; border-radius: 50%; display: inline-block; margin-right: 5px;
            animation: pulse-anim 1.5s infinite;
        }

        .logo-box {
            width: 130px; height: 130px; border-radius: 50%;
            border: 4px solid var(--gold); background: #000;
            display: flex; align-items: center; justify-content: center;
            box-shadow: 0 0 30px rgba(212, 175, 55, 0.4);
        }

        .brand-name {
            font-size: 45px; font-weight: 900; color: var(--gold);
            margin: 10px 0 0 0; text-shadow: 0 0 20px rgba(212, 175, 55, 0.5);
        }

        @keyframes move-and-flip {
            0% { transform: translateX(50px) rotateY(10deg); }
            50% { transform: translateX(-50px) rotateY(-10deg); }
            100% { transform: translateX(50px) rotateY(10deg); }
        }

        @keyframes pulse-anim {
            0% { transform: scale(0.9); opacity: 1; }
            70% { transform: scale(1.1); opacity: 0.5; }
            100% { transform: scale(0.9); opacity: 1; }
        }

        .nav-grid {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;
            max-width: 900px; margin: 25px auto 0 auto; padding: 0 10px;
        }

        .nav-btn {
            display: flex; flex-direction: column; align-items: center;
            padding: 12px; border-radius: 15px; text-decoration: none;
            background: #111; color: #fff; border: 1px solid #222; transition: 0.3s;
        }

        .nav-btn:hover { border-color: var(--gold); color: var(--gold); transform: translateY(-5px); }
        .active-nav { background: var(--gold) !important; color: #000 !important; font-weight: 900; }
        
        .contact-line { color: var(--gold); font-weight: bold; font-size: 18px; margin-top: 10px; display: block; text-decoration: none; }
    </style>
</head>
<body>

<header class="main-header">
    <div class="container text-center">
        
        <div class="corporate-row">
            <div class="info-card">
                <i class="fas fa-microchip"></i>
                <span>حالة السيرفر</span>
                <b>
                    <?php echo $server_status; ?> 
                    <span class="pulse" style="background: <?php echo ($server_status == 'متصل' ? '#22c55e' : '#ff4444'); ?>; box-shadow: 0 0 8px <?php echo ($server_status == 'متصل' ? '#22c55e' : '#ff4444'); ?>;"></span>
                </b>
            </div>

            <div class="logo-zone">
                <div class="logo-box mx-auto">
                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22C12 22 4 17 4 10C4 6.68629 6.68629 4 10 4M12 22C12 22 20 17 20 10C20 6.68629 17.3137 4 14 4" stroke="#d4af37" stroke-width="1.5" stroke-linecap="round"/>
                        <path d="M17 2L15 4M7 2L9 4M12 4V8M12 8L15 11M12 8L9 11" stroke="#d4af37" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </div>
                <h1 class="brand-name">غزلان نت</h1>
            </div>

            <div class="info-card">
                <i class="fas fa-users"></i>
                <span>المشتركين الآن</span>
                <b><?php echo $total_active; ?> متصل</b>
            </div>
        </div>

        <a href="https://wa.me/966655202" class="contact-line">
            <i class="fab fa-whatsapp"></i> 0966655202
        </a>

        <div class="nav-grid">
            <a href="index.php" class="nav-btn"><i class="fas fa-chart-pie"></i><span>الرئيسية</span></a>
            <a href="manage_subscribers.php" class="nav-btn"><i class="fas fa-address-book"></i><span>المشتركين</span></a>
            <a href="add_subscriber.php" class="nav-btn active-nav"><i class="fas fa-user-plus"></i><span>إضافة</span></a>
            <a href="sales_report.php" class="nav-btn"><i class="fas fa-file-invoice-dollar"></i><span>الأرباح</span></a>
        </div>

    </div>
</header>

<div class="container mt-4">