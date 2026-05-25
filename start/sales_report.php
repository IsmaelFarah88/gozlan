<?php 
include 'config.php'; 
include 'header.php'; 

// جلب مجموع مبيعات الشهر الحالي
$current_month = date('Y-m');
$monthly_query = mysqli_query($conn, "SELECT SUM(amount_paid) as total FROM sales_log WHERE renewal_date LIKE '$current_month%'");
$monthly_total = mysqli_fetch_assoc($monthly_query)['total'] ?? 0;

// جلب العمليات الأخيرة
$logs = mysqli_query($conn, "SELECT * FROM sales_log ORDER BY id DESC LIMIT 50");
?>

<style>
    .report-card { background: #111; border-radius: 25px; padding: 25px; border-right: 8px solid #22c55e; margin: 20px; }
    .report-title { color: #888; font-size: 18px; margin-bottom: 5px; }
    .total-amount { font-size: 40px; font-weight: 900; color: #fff; }
    
    .table-dark-custom { background: #080808; border-radius: 20px; overflow: hidden; margin-top: 20px; border: 1px solid #222; }
    .table-dark-custom th { background: #1a1a1a; color: #d4af37; padding: 15px; border: none; }
    .table-dark-custom td { padding: 15px; border-bottom: 1px solid #111; vertical-align: middle; }
    .debt-tag { background: #411; color: #f44; padding: 2px 8px; border-radius: 5px; font-size: 12px; }
</style>

<div class="container-fluid">
    <div class="report-card">
        <div class="report-title">💰 إجمالي المقبوضات لشهر (<?php echo date('m / Y'); ?>)</div>
        <div class="total-amount"><?php echo number_format($monthly_total); ?> <small style="font-size: 18px;">ل.س</small></div>
    </div>

    <div class="table-responsive p-3">
        <h4 style="color: #d4af37; margin-bottom: 20px;"><i class="fas fa-history"></i> آخر 50 عملية تجديد:</h4>
        <table class="table table-dark table-dark-custom text-center">
            <thead>
                <tr>
                    <th>المشترك</th>
                    <th>المبلغ المدفوع</th>
                    <th>سعر الباقة</th>
                    <th>الدين المتبقي</th>
                    <th>التاريخ</th>
                </tr>
            </thead>
            <tbody>
                <?php while($row = mysqli_fetch_assoc($logs)): ?>
                <tr>
                    <td style="font-weight: bold;"><?php echo $row['subscriber_name']; ?></td>
                    <td style="color: #22c55e; font-weight: 900;"><?php echo number_format($row['amount_paid']); ?></td>
                    <td><?php echo number_format($row['plan_price']); ?></td>
                    <td>
                        <?php echo ($row['remaining_debt'] > 0) ? '<span class="debt-tag">'.$row['remaining_debt'].'</span>' : '✅ 0'; ?>
                    </td>
                    <td style="color: #666; font-size: 13px;"><?php echo $row['renewal_date']; ?></td>
                </tr>
                <?php endwhile; ?>
            </tbody>
        </table>
    </div>
</div>

<?php include 'footer.php'; ?>