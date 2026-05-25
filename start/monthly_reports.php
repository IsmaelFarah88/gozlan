<?php
// 1. الإعدادات والاتصال
include_once('config.php');
include_once('header.php');

// 2. استعلام لجلب ملخص كل شهر (تجميع حسب السنة والشهر)
$query = "SELECT 
            YEAR(renewal_date) as sales_year, 
            MONTH(renewal_date) as sales_month, 
            SUM(amount_paid) as monthly_cash, 
            SUM(remaining_debt) as monthly_debt,
            COUNT(id) as total_renewals
          FROM sales_log 
          GROUP BY sales_year, sales_month 
          ORDER BY sales_year DESC, sales_month DESC";

$result = mysqli_query($conn, $query);

// مصفوفة لأسماء الشهور بالعربي لترتيب العرض
$arabic_months = [
    1 => 'كانون الثاني', 2 => 'شباط', 3 => 'آذار', 4 => 'نيسان', 
    5 => 'أيار', 6 => 'حزيران', 7 => 'تموز', 8 => 'آب', 
    9 => 'أيلول', 10 => 'تشرين الأول', 11 => 'تشرين الثاني', 12 => 'كانون الأول'
];
?>

<div style="direction: rtl; font-family: 'Cairo', sans-serif; color: white; padding: 20px; max-width: 900px; margin: auto;">
    
    <div style="text-align: center; margin-bottom: 40px;">
        <h2 style="color: #c5a059; font-weight: 900; font-size: 28px; margin-bottom: 10px;">📊 التقارير الشهرية الشاملة</h2>
        <p style="color: #888;">ملخص أداء شبكة غزلان نت حسب الشهور</p>
    </div>

    <div style="background: #1a1a1a; border-radius: 20px; overflow: hidden; border: 1px solid #333; box-shadow: 0 15px 40px rgba(0,0,0,0.5);">
        <table style="width: 100%; border-collapse: collapse; text-align: center;">
            <thead style="background: #c5a059; color: black; font-weight: 900;">
                <tr>
                    <th style="padding: 20px;">الشهر / السنة</th>
                    <th style="padding: 20px;">عدد التجديدات</th>
                    <th style="padding: 20px;">إجمالي الكاش (ل.س)</th>
                    <th style="padding: 20px;">إجمالي الديون (ل.س)</th>
                    <th style="padding: 20px;">التفاصيل</th>
                </tr>
            </thead>
            <tbody>
                <?php if(mysqli_num_rows($result) > 0): ?>
                    <?php while($row = mysqli_fetch_assoc($result)): ?>
                    <tr style="border-bottom: 1px solid #252525; transition: 0.3s;" onmouseover="this.style.background='#222'" onmouseout="this.style.background='transparent'">
                        <td style="padding: 18px; font-weight: bold;">
                            <?php echo $arabic_months[$row['sales_month']] . " " . $row['sales_year']; ?>
                        </td>
                        <td style="padding: 18px; color: #aaa;">
                            <span style="background: #333; padding: 4px 12px; border-radius: 20px; font-size: 14px;">
                                <?php echo $row['total_renewals']; ?> مشترك
                            </span>
                        </td>
                        <td style="padding: 18px; color: #00ff88; font-weight: bold; font-size: 18px;">
                            <?php echo number_format($row['monthly_cash']); ?>
                        </td>
                        <td style="padding: 18px; color: #ff4d4d; font-weight: bold;">
                            <?php echo number_format($row['monthly_debt']); ?>
                        </td>
                        <td style="padding: 18px;">
                            <a href="sales.php?month=<?php echo $row['sales_month']; ?>&year=<?php echo $row['sales_year']; ?>" 
                               style="color: #c5a059; text-decoration: none; font-size: 14px; border: 1px solid #c5a059; padding: 5px 10px; border-radius: 8px;">
                               عرض اليومي 🔍
                            </a>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                <?php else: ?>
                    <tr>
                        <td colspan="5" style="padding: 50px; color: #666; font-size: 18px;">لم يتم تسجيل أي عمليات بيع حتى الآن.</td>
                    </tr>
                <?php endif; ?>
            </tbody>
        </table>
    </div>

    <div style="margin-top: 30px; background: linear-gradient(45deg, #c5a059, #8c6d31); padding: 20px; border-radius: 15px; color: black; text-align: center;">
        <h3 style="margin: 0; font-weight: 900;">إجمالي أرباح غزلان نت التاريخية 🦌</h3>
        <?php 
            $all_time = mysqli_query($conn, "SELECT SUM(amount_paid) as total FROM sales_log");
            $total_all = mysqli_fetch_assoc($all_time);
        ?>
        <h1 style="margin: 10px 0; font-size: 38px;"><?php echo number_format($total_all['total'] ?? 0); ?> <small style="font-size: 16px;">ل.س</small></h1>
    </div>

    <div style="text-align: center; margin-top: 30px; padding-bottom: 30px;">
        <a href="index.php" style="color: #666; text-decoration: none; border-bottom: 1px solid #333; padding-bottom: 3px;">🔙 العودة للرئيسية</a>
    </div>

</div>

<?php include_once('footer.php'); ?>