<?php
// إخفاء التنبيهات لضمان مظهر احترافي واستقرار كامل
error_reporting(E_ERROR | E_PARSE);

include_once('config.php');
include_once('header.php');

$today = date('Y-m-d');
$current_month = date('m');

// 1. الإحصائيات المالية
$q_today = mysqli_query($conn, "SELECT SUM(amount_paid) as daily FROM sales_log WHERE renewal_date = '$today'");
$daily_profit = mysqli_fetch_assoc($q_today)['daily'] ?? 0;

$q_month = mysqli_query($conn, "SELECT SUM(amount_paid) as monthly FROM sales_log WHERE MONTH(renewal_date) = '$current_month'");
$monthly_profit = mysqli_fetch_assoc($q_month)['monthly'] ?? 0;

$q_debts = mysqli_query($conn, "SELECT SUM(remaining_debt) as total_debts FROM sales_log");
$total_debts = mysqli_fetch_assoc($q_debts)['total_debts'] ?? 0;

// 2. تنبيهات الانتهاء
$expiry_warning_date = date('Y-m-d', strtotime('+2 days'));
$q_warning = mysqli_query($conn, "SELECT * FROM subscribers WHERE expiry_date <= '$expiry_warning_date' AND expiry_date >= '$today' ORDER BY expiry_date ASC");

// 3. الاتصال بالميكروتك وجلب المتصلين
$active_users = [];
if ($API->connect($router_ip, $router_user, $router_pass)) {
    $active_users = $API->comm("/ppp/active/print");
    $API->disconnect();
}

// ترتيب المتصلين تلقائياً حسب الأكثر سحباً للتحميل (Download)
usort($active_users, function($a, $b) {
    return ($b['bytes-out'] ?? 0) <=> ($a['bytes-out'] ?? 0);
});

// دالة تحويل الوحدات
function formatBytes($bytes, $precision = 2) {
    $units = array('B', 'KB', 'MB', 'GB', 'TB');
    $bytes = max($bytes, 0);
    $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
    $pow = min($pow, count($units) - 1);
    $bytes /= pow(1024, $pow);
    return round($bytes, $precision) . ' ' . $units[$pow];
}

// دالة إصلاح الرقم السوري تلقائياً
function fixPhone($phone) {
    $phone = preg_replace('/[^0-9]/', '', $phone);
    $phone = ltrim($phone, '0');
    if (strlen($phone) == 9 && strpos($phone, '9') === 0) { $phone = '963' . $phone; }
    return $phone;
}
?>

<div style="direction: rtl; font-family: 'Cairo', sans-serif; color: white; padding: 20px; width: 98%; margin: auto;">

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px;">
        <a href="add_subscriber.php" style="background: linear-gradient(45deg, #c5a059, #8c6d31); color: black; padding: 20px; border-radius: 15px; text-decoration: none; font-weight: 900; font-size: 22px; text-align: center; box-shadow: 0 10px 20px rgba(197,160,89,0.2);">➕ إضافة مشترك جديد</a>
        <a href="subscribers.php" style="background: #333; color: white; padding: 20px; border-radius: 15px; text-decoration: none; font-weight: 900; font-size: 22px; text-align: center; border: 1px solid #444;">👥 إدارة قائمة المشتركين</a>
    </div>

    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px;">
        <div style="background: #1a1a1a; border-right: 5px solid #00ff88; padding: 15px; border-radius: 10px;">
            <span style="color: #888;">💰 كاش اليوم</span>
            <h2 style="color: #00ff88;"><?php echo number_format($daily_profit); ?></h2>
        </div>
        <div style="background: #1a1a1a; border-right: 5px solid #c5a059; padding: 15px; border-radius: 10px;">
            <span style="color: #888;">📅 شهر <?php echo date('m'); ?></span>
            <h2 style="color: #c5a059;"><?php echo number_format($monthly_profit); ?></h2>
        </div>
        <div style="background: #1a1a1a; border-right: 5px solid #ff4d4d; padding: 15px; border-radius: 10px;">
            <span style="color: #888;">⚠️ إجمالي الديون</span>
            <h2 style="color: #ff4d4d;"><?php echo number_format($total_debts); ?></h2>
        </div>
    </div>

    <div style="background: #1a1a1a; padding: 15px; border-radius: 15px; border: 1px solid #333; margin-bottom: 25px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
        <h4 style="margin: 0; color: #c5a059;"><i class="fas fa-bolt"></i> لوحة تحكم غزلان نت الذكية</h4>
        <div style="display: flex; gap: 10px;">
            <a href="disconnect_expired.php" onclick="return confirm('⚠️ هل تريد فصل المنتهيين فوراً من السيرفر؟')" style="background: #ef4444; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; border: 1px solid #b91c1c;">
                <i class="fas fa-plug-circle-xmark"></i> فصل المنتهيين
            </a>
            <a href="sync_users.php" style="background: #007bff; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                <i class="fas fa-sync"></i> سحب البيانات
            </a>
        </div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1.3fr; gap: 25px;">
        
        <div style="background: #1a1a1a; border-radius: 15px; border: 1px solid #333; padding: 20px;">
            <h3 style="color: #ff4d4d; border-bottom: 1px solid #333; padding-bottom: 10px;">🚨 تنبيهات الانتهاء</h3>
            <?php while($warn = mysqli_fetch_assoc($q_warning)): 
                $wa_msg = "🌟 *تحية طيبة من إدارة غزلان نت* 🌟\n\n";
                $wa_msg .= "عزيزنا المشترك: *" . $warn['fullname'] . "* 👤\n";
                $wa_msg .= "نحيطكم علماً بأن اشتراككم الحالي أوشك على الانتهاء.\n\n";
                $wa_msg .= "📅 *تاريخ الانتهاء:* " . $warn['expiry_date'] . "\n\n";
                $wa_msg .= "يرجى التكرم بزيارة مركز التجديد لضمان استمرار الخدمة. 📡\n\n";
                $wa_msg .= "🦌 *غزلان نت - اختيارك الأفضل* 🦌";
                
                $fixed_phone = fixPhone($warn['phone']);
                $wa_link = "https://api.whatsapp.com/send?phone=" . $fixed_phone . "&text=" . urlencode($wa_msg);
            ?>
            <div style="background: #222; padding: 15px; border-radius: 12px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; border-right: 4px solid #ff4d4d;">
                <div>
                    <b><?php echo $warn['fullname']; ?></b><br>
                    <small style="color: #888;">ينتهي في: <b style="color: #ff9999;"><?php echo $warn['expiry_date']; ?></b></small>
                </div>
                <div style="display: flex; gap: 5px;">
                    <a href="<?php echo $wa_link; ?>" target="_blank" style="background: #25d366; color: white; padding: 8px; border-radius: 5px; text-decoration: none; font-size: 12px; font-weight: bold;">💬 تذكير</a>
                    <a href="extend_24h.php?id=<?php echo $warn['id']; ?>" onclick="return confirm('تمديد 24 ساعة؟')" style="background: #007bff; color: white; padding: 8px; border-radius: 5px; text-decoration: none; font-size: 12px;">⏳ تمديد</a>
                </div>
            </div>
            <?php endwhile; ?>
        </div>

        <div style="background: #1a1a1a; border-radius: 15px; border: 1px solid #333; overflow: hidden;">
            <div style="background: #333; padding: 15px; color: #c5a059; display: flex; justify-content: space-between;">
                <span>🟢 المتصلون حالياً (مرتب حسب السحب)</span>
                <span><?php echo count($active_users); ?> جهاز</span>
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: right;">
                <tr style="background: #252525; color: #777;">
                    <th style="padding: 12px;">المشترك</th>
                    <th style="padding: 12px;">الاستهلاك 📊</th>
                    <th style="padding: 12px; text-align: center;">IP / المـدة ⏱️</th>
                </tr>
                <?php foreach($active_users as $user): 
                    $u_name = $user['name'];
                    
                    $byte_out = isset($user['bytes-out']) ? $user['bytes-out'] : 0;
                    $byte_in  = isset($user['bytes-in']) ? $user['bytes-in'] : 0;
                    
                    $total_gb = ($byte_out + $byte_in) / 1073741824;
                    $alert_bg = ($total_gb > 5) ? 'background: rgba(255, 77, 77, 0.1);' : '';

                    $down = formatBytes($byte_out);
                    $up = formatBytes($byte_in);
                    $total = formatBytes($byte_out + $byte_in);

                    $res = mysqli_query($conn, "SELECT fullname FROM subscribers WHERE username = '$u_name' LIMIT 1");
                    $db_u = mysqli_fetch_assoc($res);
                ?>
                <tr style="border-bottom: 1px solid #222; <?php echo $alert_bg; ?>">
                    <td style="padding: 12px;">
                        <b style="color: #c5a059;"><?php echo $db_u['fullname'] ?? "غير معروف"; ?></b><br>
                        <small style="color: #666;"><?php echo $u_name; ?></small>
                    </td>
                    <td style="padding: 12px;">
                        <div style="font-size: 11px;">
                            <span style="color: #00ff88;">⬇️ <?php echo $down; ?></span> | 
                            <span style="color: #ff4d4d;">⬆️ <?php echo $up; ?></span><br>
                            <b style="color: #fff;">💎 الإجمالي: <?php echo $total; ?></b>
                            <?php if($total_gb > 5): ?> 
                                <span style="color: #ff4d4d; font-weight: bold;">⚠️ سحب عالي</span>
                            <?php endif; ?>
                        </div>
                    </td>
                    <td style="padding: 12px; text-align: center;">
                        <span style="color: #007bff; font-size: 10px;"><?php echo $user['address'] ?? '0.0.0.0'; ?></span><br>
                        <span style="color: #aaa; font-size: 10px;"><?php echo $user['uptime'] ?? '0s'; ?></span>
                    </td>
                </tr>
                <?php endforeach; ?>
            </table>
        </div>
    </div>
</div>

<?php include_once('footer.php'); ?>