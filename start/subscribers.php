<?php 
include 'config.php'; 
include 'header.php'; 

// كود الحذف إذا ضغطت على زر الحذف
if (isset($_GET['delete'])) {
    $id = mysqli_real_escape_string($conn, $_GET['delete']);
    mysqli_query($conn, "DELETE FROM subscribers WHERE id = '$id'");
    header("Location: subscribers.php?msg=deleted");
}
?>

<div style="direction: rtl; font-family: 'Cairo', sans-serif; color: white; padding: 20px; width: 98%; margin: auto;">
    
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px;">
        <h2 style="color: #c5a059; margin: 0;">👥 إدارة كافة المشتركين (غزلان نت)</h2>
        <a href="add_subscriber.php" style="background: #c5a059; color: black; padding: 10px 25px; border-radius: 12px; text-decoration: none; font-weight: bold;">➕ إضافة مشترك جديد</a>
    </div>

    <div style="background: #1a1a1a; padding: 15px; border-radius: 15px; margin-bottom: 20px; border: 1px solid #333;">
        <input type="text" id="searchInput" onkeyup="searchTable()" placeholder="🔍 ابحث بالاسم، اليوزر، أو رقم الهاتف..." 
        style="width: 100%; padding: 12px; border-radius: 10px; border: 1px solid #444; background: #000; color: white; text-align: right; font-size: 16px;">
    </div>

    <div style="background: #1a1a1a; border-radius: 20px; border: 1px solid #333; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
        <table id="subscribersTable" style="width: 100%; border-collapse: collapse; text-align: right; font-size: 15px;">
            <thead>
                <tr style="background: #333; color: #c5a059;">
                    <th style="padding: 15px;">الاسم الكامل</th>
                    <th style="padding: 15px;">اليوزر (User)</th>
                    <th style="padding: 15px;">الهاتف</th>
                    <th style="padding: 15px; text-align: center;">الباقة</th>
                    <th style="padding: 15px; text-align: center;">تاريخ الانتهاء</th>
                    <th style="padding: 15px; text-align: center;">الملاحظات</th>
                    <th style="padding: 15px; text-align: center;">الإجراءات</th>
                </tr>
            </thead>
            <tbody>
                <?php 
                $res = mysqli_query($conn, "SELECT * FROM subscribers ORDER BY id DESC");
                while($row = mysqli_fetch_assoc($res)): 
                    // تلوين تاريخ الانتهاء إذا كان قريباً
                    $expiry_color = (strtotime($row['expiry_date']) < strtotime('+2 days')) ? '#ff4d4d' : '#00ff88';
                ?>
                <tr style="border-bottom: 1px solid #222;" onmouseover="this.style.background='#1f1f1f'" onmouseout="this.style.background='transparent'">
                    <td style="padding: 15px; font-weight: bold;">👤 <?php echo $row['fullname']; ?></td>
                    <td style="padding: 15px; font-family: monospace; color: #aaa;"><?php echo $row['username']; ?></td>
                    <td style="padding: 15px; color: #007bff;"><?php echo $row['phone']; ?></td>
                    <td style="padding: 15px; text-align: center;"><?php echo $row['plan_name']; ?></td>
                    <td style="padding: 15px; text-align: center; font-weight: bold; color: <?php echo $expiry_color; ?>;"><?php echo $row['expiry_date']; ?></td>
                    
                    <td style="padding: 15px; text-align: center;">
                        <?php if(!empty($row['notes'])): ?>
                            <span title="<?php echo $row['notes']; ?>" style="cursor: pointer; color: #c5a059; font-size: 18px;">📝</span>
                        <?php else: ?>
                            <span style="color: #444;">-</span>
                        <?php endif; ?>
                    </td>

                    <td style="padding: 15px; text-align: center;">
                        <div style="display: flex; gap: 5px; justify-content: center;">
                            <a href="renew.php?id=<?php echo $row['id']; ?>" style="background: #28a745; color: white; padding: 5px 10px; border-radius: 6px; text-decoration: none; font-size: 12px;">تجديد</a>
                            <a href="edit_subscriber.php?id=<?php echo $row['id']; ?>" style="background: #007bff; color: white; padding: 5px 10px; border-radius: 6px; text-decoration: none; font-size: 12px;">تعديل</a>
                            <a href="subscribers.php?delete=<?php echo $row['id']; ?>" onclick="return confirm('هل أنت متأكد من حذف المشترك؟')" style="background: #dc3545; color: white; padding: 5px 10px; border-radius: 6px; text-decoration: none; font-size: 12px;">حذف</a>
                        </div>
                    </td>
                </tr>
                <?php endwhile; ?>
            </tbody>
        </table>
    </div>
</div>

<script>
// كود البحث السريع في الجدول
function searchTable() {
    var input, filter, table, tr, td, i, txtValue;
    input = document.getElementById("searchInput");
    filter = input.value.toUpperCase();
    table = document.getElementById("subscribersTable");
    tr = table.getElementsByTagName("tr");

    for (i = 1; i < tr.length; i++) {
        tr[i].style.display = "none";
        td = tr[i].getElementsByTagName("td");
        for (var j = 0; j < td.length; j++) {
            if (td[j]) {
                txtValue = td[j].textContent || td[j].innerText;
                if (txtValue.toUpperCase().indexOf(filter) > -1) {
                    tr[i].style.display = "";
                    break;
                }
            }
        }
    }
}
</script>

<?php include 'footer.php'; ?>