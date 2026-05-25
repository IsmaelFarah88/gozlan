<?php
// 1. الإعدادات والاتصال
include_once('config.php');
include_once('header.php');

// 2. تحديد التاريخ المطلوب عرض أرباحه (اليوم افتراضياً)
$today = date('Y-m-d');
$target_date = isset($_GET['date']) ? mysqli_real_escape_string($conn, $_GET['date']) : $today;

// 3. جلب مجموع المبالغ والديون لهذا التاريخ
$sum_query = "SELECT SUM(amount_paid) as total_cash, SUM(remaining_debt) as total_debt 
              FROM sales_log WHERE renewal_date = '$target_date'";
$sum_res = mysqli_query($conn, $sum_query);
$totals = mysqli_fetch_assoc($sum_res);

$total_cash = $totals['total_cash'] ?? 0;
$total_debt = $totals['total_debt'] ?? 0;

// 4. جلب قائمة المبيعات المفصلة
$sales_query = "SELECT * FROM sales_log WHERE renewal_date = '$target_date' ORDER BY id DESC";
$sales_res = mysqli_query($conn, $sales_query);
?>

<div style="direction: rtl; font-family: 'Cairo', sans-serif; color: white; padding: 20px; max-width: 1000px; margin: auto;">
    
    <h2 style="text-align: center; color: #c5a059; font-weight: 900; margin-bottom: 30px;">💰 سجل مبيعات وأرباح غزلان نت 🦌</h2>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px;">
        <div style="background: rgba(0, 255, 136, 0.05); padding: 25px; border-radius: 20px; border: 1px solid #00ff88; text-align: center; box-shadow: 0 10px 20px rgba(0,0,0,0.3);">
            <p style="margin: 0; color: #00ff88; font-size: 16px;">إجمالي المقبوض (كاش اليوم)</p>
            <h1 style="margin: 10px 0; font-size: 35px; font-weight: 900; color: #fff;">
                <?php echo number_format($total_cash); ?> <span style="font-size: 16px;">ل.س</span>
            </h1>
        </div>
        
        <div style="background: rgba(255, 77, 77, 0.05); padding: 25px; border-radius: 20px; border: 1px solid #ff4d4d; text-align: center; box-shadow: 0 10px 20px rgba(0,0,0,0.3);">
            <p style="margin: 0; color: #ff4d4d; font-size: 16px;">إجمالي الديون (المتبقي)</p>
            <h1 style="margin: 10px 0; font-size: 35px; font-weight: 900; color: #fff;">
                <?php echo number_format($total_debt); ?> <span style="font-size: 16px;">ل.س</span>
            </h1>
        </div>
    </div>

    <div style="background: #1a1a1a; padding: 20px; border-radius: 20px; border: 1px solid #333; margin-bottom: 30px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 15px;">
        
        <form method="GET" style="display: flex; align-items: center; gap: 10px;">
            <label style="color: #aaa;">عرض تاريخ:</label>
            <input type="date" name="date" value="<?php echo $target_date; ?>" 
                   style="padding: 10px; border-radius: 10px; border: 1px solid #c5a059; background: #121212; color: white; cursor: pointer;">
            <button type="submit" style="padding: 10px 20px; background: #c5a059; border: none; border-radius: 10px; color: black; font-weight: bold; cursor: pointer;">
                تحديث 📊
            </button>
        </form>

        <a href="export_sales.php?date=<?php echo $target_date; ?>" 
           style="background: #28a745; color: white; padding: 12px 25px; border-radius: 10px; text-decoration: none; font-weight: bold; display: flex; align-items: center; gap: 8px; border: 1px solid #1e7e34; transition: 0.3s;">
           📥 تحميل تقرير Excel
        </a>
    </div>

    <div style="background: #1a1a1a; border-radius: 20px; overflow: hidden; border: 1px solid #333; box-shadow: 0 15px 30px rgba(0,0,0,0.5);">
        <table style="width: 100%; border-collapse: collapse; text-align: right;">
            <thead style="background: #c5a059; color: black;">
                <tr>
                    <th style="padding: 18px;">المشترك</th>
                    <th style="padding: 18px; text-align: center;">يوزر الميكروتك</th>
                    <th style="padding: 18px; text-align: center;">الباقة</th>
                    <th style="padding: 18px; text-align: center;">المبلغ المقبوض</th>
                    <th style="padding: 18px; text-align: center;">الدين المتبقي</th>
                </tr>
            </thead>
            <tbody>
                <?php if(mysqli_num_rows($sales_res) > 0): ?>
                    <?php while($row = mysqli_fetch_assoc($sales_res)): ?>
                    <tr style="border-bottom: 1px solid #252525; transition: 0.2s;" onmouseover="this.style.background='#222'" onmouseout="this.style.background='transparent'">
                        <td style="padding: 18px; font-weight: bold; color: #fff;"><?php echo $row['subscriber_name']; ?></td>
                        <td style="padding: 18px; text-align: center; color: #888; font-family: monospace;"><?php echo $row['username']; ?></td>
                        <td style="padding: 18px; text-align: center;">
                            <span style="background: #333; color: #c5a059; padding: 5px 12px; border-radius: 8px; font-size: 13px; border: 1px solid #444;">
                                <?php echo $row['plan_name']; ?>
                            </span>
                        </td>
                        <td style="padding: 18px; text-align: center; color: #00ff88; font-weight: bold;">
                            <?php echo number_format($row['amount_paid']); ?> <small>ل.س</small>
                        </td>
                        <td style="padding: 18px; text-align: center;">
                            <?php if($row['remaining_debt'] > 0): ?>
                                <span style="color: #ff4d4d; font-weight: bold;"><?php echo number_format($row['remaining_debt']); ?></span>
                            <?php else: ?>
                                <span style="color: #444;">لا يوجد</span>
                            <?php endif; ?>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                <?php else: ?>
                    <tr>
                        <td colspan="5" style="padding: 50px; text-align: center; color: #666; font-size: 18px;">
                            🔍 لا توجد عمليات بيع مسجلة لهذا التاريخ.
                        </td>
                    </tr>
                <?php endif; ?>
            </tbody>
        </table>
    </div>

    <div style="text-align: center; margin-top: 40px; padding-bottom: 40px;">
        <a href="index.php" style="color: #666; text-decoration: none; font-size: 14px; border-bottom: 1px solid #333; padding-bottom: 5px;">
            🔙 العودة إلى لوحة التحكم الرئيسية
        </a>
    </div>

</div>

<?php include_once('footer.php'); ?>