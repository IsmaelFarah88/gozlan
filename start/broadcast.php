<?php
include_once('config.php');
include_once('header.php');

// نص الرسالة الافتراضي (فيك تغيره من هون أو من الفورم)
$default_msg = "🌟 أسرة غزلان نت تهنئكم بحلول عيد الفطر المبارك 🌟\n\nكل عام وأنتم بخير أعاده الله علينا وعليكم باليمن والبركات.\nنتمنى لكم أوقاتاً سعيدة مع خدماتنا.\n\n🦌 إدارة غزلان نت 🦌";

// جلب جميع المشتركين الذين لديهم أرقام هواتف
$sql = "SELECT fullname, phone FROM subscribers WHERE phone IS NOT NULL AND phone != ''";
$result = mysqli_query($conn, $sql);
?>

<style>
    .bc-container { max-width: 900px; margin: 30px auto; background: #121212; padding: 30px; border-radius: 25px; border: 1px solid #c5a059; direction: rtl; }
    .msg-box { width: 100%; height: 150px; background: #000; border: 1px solid #333; color: #fff; padding: 15px; border-radius: 15px; margin-bottom: 20px; font-family: 'Cairo'; resize: none; font-size: 16px; border-right: 5px solid #c5a059; }
    .sub-list-item { display: flex; justify-content: space-between; align-items: center; padding: 15px; background: #1a1a1a; margin-bottom: 10px; border-radius: 12px; border: 1px solid #222; transition: 0.3s; }
    .sub-list-item:hover { border-color: #25d366; background: rgba(37, 211, 102, 0.05); }
    .btn-send-wa { background: #25d366; color: white; padding: 8px 20px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 14px; display: flex; align-items: center; gap: 8px; }
    .btn-send-wa:hover { background: #1da851; transform: scale(1.05); }
    .status-badge { font-size: 12px; color: #888; }
</style>

<div class="bc-container">
    <h2 style="text-align: center; color: #c5a059; font-weight: 900; margin-bottom: 10px;">📢 مرسل الرسائل الجماعي | غزلان نت</h2>
    <p style="text-align: center; color: #666; margin-bottom: 30px;">أرسل تهاني العيد والمناسبات لجميع المشتركين بلمسة واحدة</p>

    <div style="margin-bottom: 30px;">
        <label style="color: #c5a059; display: block; margin-bottom: 10px; font-weight: bold;">📝 نص الرسالة المراد إرسالها:</label>
        <textarea id="mainMsg" class="msg-box"><?php echo $default_msg; ?></textarea>
        <p style="font-size: 12px; color: #555;">* ملاحظة: سيتم فتح واتساب لكل مشترك عند الضغط على زر الإرسال بجانبه.</p>
    </div>

    <div style="border-top: 1px solid #333; padding-top: 20px;">
        <h4 style="color: #fff; margin-bottom: 20px;">👥 قائمة المشتركين المستهدفين:</h4>
        
        <div id="subscribersList">
            <?php while($row = mysqli_fetch_assoc($result)): ?>
            <div class="sub-list-item">
                <div>
                    <span style="color: #fff; font-weight: bold; display: block;"><?php echo $row['fullname']; ?></span>
                    <span class="status-badge">📞 <?php echo $row['phone']; ?></span>
                </div>
                
                <a href="javascript:void(0)" 
                   onclick="sendWhatsApp('<?php echo $row['phone']; ?>')" 
                   class="btn-send-wa">
                    <i class="fab fa-whatsapp"></i> إرسال الآن
                </a>
            </div>
            <?php endwhile; ?>
        </div>
    </div>
</div>

<script>
function sendWhatsApp(phone) {
    // جلب النص المكتوب في المربع (عشان إذا عدلت عليه يبعت التعديل)
    let msg = document.getElementById('mainMsg').value;
    
    // تشفير النص ليتناسب مع رابط URL
    let encodedMsg = encodeURIComponent(msg);
    
    // فتح رابط الواتساب في نافذة جديدة
    let waUrl = "https://api.whatsapp.com/send?phone=" + phone + "&text=" + encodedMsg;
    window.open(waUrl, '_blank');
}
</script>

<?php include_once('footer.php'); ?>