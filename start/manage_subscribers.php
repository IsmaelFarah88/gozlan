<?php 
/**
 * نظام إدارة غزلان نت - لوحة التحكم الشاملة
 * المبرمج: أمجد
 */

include_once('config.php'); 
include_once('header.php'); 

$view = isset($_GET['view']) ? $_GET['view'] : 'all';

if ($view == 'expired') {
    $sql = "SELECT * FROM subscribers WHERE expiry_date < CURDATE() ORDER BY id DESC";
    $page_title = "🚫 المشتركين المنفصلين";
} else {
    $sql = "SELECT * FROM subscribers ORDER BY id DESC";
    $page_title = "👥 إدارة جميع المشتركين";
}

$result = mysqli_query($conn, $sql);

$active_users = array();
if ($API->connect($router_ip, $router_user, $router_pass)) {
    $pppoe_active = $API->comm("/interface/pppoe-server/active-print");
    $hotspot_active = $API->comm("/ip/hotspot/active/print");
    
    if(is_array($pppoe_active)) {
        foreach($pppoe_active as $u) { if(isset($u['user'])) $active_users[] = $u['user']; }
    }
    if(is_array($hotspot_active)) {
        foreach($hotspot_active as $u) { if(isset($u['user'])) $active_users[] = $u['user']; }
    }
    $API->disconnect();
}
?>

<style>
    body { background: #0c0c0c; color: #eee; }
    .page-header { padding: 25px; border-right: 6px solid #d4af37; margin: 20px 0; background: rgba(212,175,55,0.05); }
    .page-header h2 { color: #d4af37; font-weight: 900; margin: 0; text-shadow: 0 0 10px rgba(212,175,55,0.3); }
    
    .search-container { max-width: 700px; margin: 0 auto 40px; position: relative; }
    #smartSearch {
        height: 60px; border-radius: 30px; background: #151515; border: 2px solid #222;
        color: #d4af37; padding: 0 30px; font-size: 20px; text-align: center;
        transition: 0.4s; box-shadow: 0 15px 35px rgba(0,0,0,0.7);
    }
    #smartSearch:focus { border-color: #d4af37; outline: none; }

    .id-grid { 
        display: grid; 
        grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); 
        gap: 30px; padding: 20px; 
    }

    .sub-card {
        background: linear-gradient(165deg, #1a1a1a, #0a0a0a);
        border-radius: 25px; border: 1px solid #252525;
        transition: 0.4s ease-in-out; position: relative; overflow: hidden;
    }
    .sub-card:hover { transform: translateY(-12px); border-color: #d4af37; }

    .status-bar { height: 6px; width: 100%; position: absolute; top: 0; }
    .bg-active { background: #22c55e; box-shadow: 0 2px 10px #22c55e; }
    .bg-warning { background: #d4af37; }
    .bg-expired { background: #ef4444; box-shadow: 0 2px 10px #ef4444; }

    .card-body { padding: 25px; }
    .sub-name { font-size: 24px; font-weight: 900; color: #fff; display: block; margin-bottom: 5px; }
    .online-tag { font-size: 11px; padding: 3px 10px; border-radius: 10px; margin-right: 10px; background: #22c55e; color: #fff; vertical-align: middle; }

    .info-line { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #222; }
    .info-label { color: #888; font-size: 14px; }
    .info-value { color: #fff; font-weight: bold; }

    .card-actions { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; padding: 15px; background: rgba(0,0,0,0.3); }
    .btn-sq { 
        height: 45px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
        text-decoration: none; font-size: 18px; transition: 0.3s;
    }
    .btn-wa-msg { background: #064e3b; color: #10b981; } 
    .btn-wa-bell { background: #451a03; color: #f59e0b; } 
    
    /* زر المعايدة الذهبي */
    .btn-eid { 
        background: linear-gradient(45deg, #d4af37, #b8860b); 
        color: #000 !important; 
        animation: pulse-gold 2s infinite;
    }
    @keyframes pulse-gold {
        0% { box-shadow: 0 0 0 0 rgba(212, 175, 55, 0.4); }
        70% { box-shadow: 0 0 0 10px rgba(212, 175, 55, 0); }
        100% { box-shadow: 0 0 0 0 rgba(212, 175, 55, 0); }
    }

    .btn-edit-tool { background: #222; color: #aaa; }
    .btn-delete-tool { background: #2d0a0a; color: #f44; }

    .btn-wide {
        grid-column: span 2; height: 50px; border-radius: 15px; display: flex;
        align-items: center; justify-content: center; gap: 8px; text-decoration: none; font-weight: 900;
        transition: 0.3s;
    }
    .btn-renew-gold { background: #d4af37; color: #000; }
    .btn-print-white { background: #eee; color: #000; }
    .btn-filler { grid-column: span 1; visibility: hidden; } /* لضبط توازن الشبكة */
</style>

<div class="container-fluid">
    <div class="page-header d-flex justify-content-between align-items-center">
        <h2><?php echo $page_title; ?></h2>
        <div class="text-muted">غزلان نت - الإصدار الاحترافي</div>
    </div>

    <div class="search-container">
        <input type="text" id="smartSearch" class="form-control" placeholder="🔍 ابحث بالاسم أو اليوزر...">
    </div>

    <div class="id-grid" id="subsList">
        <?php while($row = mysqli_fetch_assoc($result)): 
            $days_left = floor((strtotime($row['expiry_date']) - strtotime(date('Y-m-d'))) / 86400);
            $is_online = in_array($row['username'], $active_users);
            
            $status_class = "bg-active";
            if ($days_left < 0) $status_class = "bg-expired";
            elseif ($days_left <= 3) $status_class = "bg-warning";

            // الرسائل
            $wa_settings = "🦌 غزلان نت 🦌\nبيانات اشتراكك:\n👤 يوزر: `{$row['username']}`\n🔑 باسوورد: `{$row['password']}`\n📅 انتهاء: {$row['expiry_date']}";
            $wa_alert = "🦌 تنبيه غزلان نت 🦌\nأهلاً بك {$row['fullname']}\nنذكركم بأن موعد تجديد اشتراككم هو {$row['expiry_date']}.";
            $wa_eid = "🌟 أسرة غزلان نت تهنئكم بحلول عيد الفطر المبارك 🌟\n\nأهلاً بك صديقنا {$row['fullname']}\nكل عام وأنتم بخير أعاده الله علينا وعليكم باليمن والبركات.\n\n🦌 إدارة غزلان نت 🦌";
        ?>
            <div class="sub-card">
                <div class="status-bar <?php echo $status_class; ?>"></div>
                <div class="card-body">
                    <span class="sub-name">
                        <?php echo $row['fullname']; ?>
                        <?php if($is_online): ?>
                            <span class="online-tag pulse">متصل</span>
                        <?php endif; ?>
                    </span>
                    
                    <div class="info-line">
                        <span class="info-label">👤 اسم المستخدم</span>
                        <span class="info-value"><?php echo $row['username']; ?></span>
                    </div>
                    <div class="info-line">
                        <span class="info-label">📅 تاريخ الانتهاء</span>
                        <span class="info-value" style="color: <?php echo ($days_left < 0 ? '#ef4444' : '#fff'); ?>;">
                            <?php echo $row['expiry_date']; ?>
                        </span>
                    </div>
                </div>

                <div class="card-actions">
                    <a href="https://api.whatsapp.com/send?phone=<?php echo $row['phone']; ?>&text=<?php echo urlencode($wa_settings); ?>" class="btn-sq btn-wa-msg" title="إرسال الإعدادات">
                        <i class="fab fa-whatsapp"></i>
                    </a>
                    <a href="https://api.whatsapp.com/send?phone=<?php echo $row['phone']; ?>&text=<?php echo urlencode($wa_alert); ?>" class="btn-sq btn-wa-bell" title="تنبيه بالموعد">
                        <i class="fas fa-paper-plane"></i>
                    </a>
                    
                    <a href="https://api.whatsapp.com/send?phone=<?php echo $row['phone']; ?>&text=<?php echo urlencode($wa_eid); ?>" class="btn-sq btn-eid" title="معايدة العيد">
                        <i class="fas fa-moon"></i>
                    </a>

                    <a href="edit_subscriber.php?id=<?php echo $row['id']; ?>" class="btn-sq btn-edit-tool">
                        <i class="fas fa-user-edit"></i>
                    </a>
                    <a href="javascript:void(0)" onclick="confirmDelete(<?php echo $row['id']; ?>, '<?php echo $row['fullname']; ?>')" class="btn-sq btn-delete-tool">
                        <i class="fas fa-trash-alt"></i>
                    </a>

                    <a href="renew.php?id=<?php echo $row['id']; ?>" class="btn-wide btn-renew-gold">
                        <i class="fas fa-sync"></i> تجديد
                    </a>
                    <button onclick="printUser('<?php echo $row['fullname']; ?>', '<?php echo $row['username']; ?>', '<?php echo $row['password']; ?>', '<?php echo $row['plan_name'] ?? 'باقة غزلان'; ?>', '<?php echo $row['expiry_date']; ?>', '<?php echo $row['phone']; ?>')" class="btn-wide btn-print-white">
                        <i class="fas fa-print"></i> كرت
                    </button>
                </div>
            </div>
        <?php endwhile; ?>
    </div>
</div>

<script>
document.getElementById('smartSearch').addEventListener('input', function() {
    let filter = this.value.toLowerCase();
    document.querySelectorAll('.sub-card').forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(filter) ? "block" : "none";
    });
});

function confirmDelete(id, name) {
    if (confirm("⚠️ يا أمجد، متأكد من حذف: " + name + "؟")) {
        window.location.href = "delete_subscriber.php?id=" + id;
    }
}

function printUser(name, user, pass, plan, expiry, phone) {
    var win = window.open('', '', 'height=600,width=500');
    win.document.write('<html><body style="direction:rtl; text-align:center; font-family:Arial;">');
    win.document.write('<div style="border:5px solid #d4af37; padding:20px; border-radius:15px;">');
    win.document.write('<h1 style="color:#d4af37;">🦌 غزلان نت</h1>');
    win.document.write('<p><b>الاسم:</b> '+name+'</p>');
    win.document.write('<p><b>اليوزر:</b> '+user+'</p>');
    win.document.write('<p><b>كلمة السر:</b> '+pass+'</p>');
    win.document.write('<p><b>الانتهاء:</b> '+expiry+'</p>');
    win.document.write('</div></body></html>');
    win.document.close();
    win.print();
}
</script>

<?php include 'footer.php'; ?>