package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ExitToApp
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import net.ghazlan.app.api.Bill
import net.ghazlan.app.api.Subscriber
import net.ghazlan.app.ui.theme.*
import net.ghazlan.app.utils.NetworkClient
import net.ghazlan.app.utils.SessionManager
import net.ghazlan.app.utils.toLocaleString
import net.ghazlan.app.utils.formatBytes

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SubscriberDashboard(
    sessionManager: SessionManager,
    onLogout: () -> Unit
) {
    var selectedTab by remember { mutableStateOf(0) }
    var subscriber by remember { mutableStateOf<Subscriber?>(null) }
    var bills by remember { mutableStateOf<List<Bill>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    val loadData = {
        isLoading = true
        errorMessage = null
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.getSubscriberMe()
                if (response.isSuccessful && response.body() != null) {
                    subscriber = response.body()!!.subscriber
                    bills = response.body()!!.bills
                } else {
                    errorMessage = "فشل جلب بيانات الاشتراك"
                }
            } catch (e: Exception) {
                errorMessage = "خطأ في الاتصال بالشبكة"
                e.printStackTrace()
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(Unit) {
        loadData()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(PremiumBackgroundBrush)
    ) {
        // App Header
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(0.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.5f))
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(
                        text = "بوابة المشترك",
                        color = Gold,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Black
                    )
                    Text(
                        text = subscriber?.fullname ?: sessionManager.userFullName ?: "",
                        color = Color.White,
                        fontSize = 13.sp
                    )
                }

                Row {
                    IconButton(onClick = { loadData() }) {
                        Icon(imageVector = Icons.Filled.Refresh, contentDescription = "تحديث", tint = Gold)
                    }
                    IconButton(onClick = {
                        sessionManager.logout()
                        onLogout()
                    }) {
                        Icon(imageVector = Icons.Filled.ExitToApp, contentDescription = "خروج", tint = Color.Red)
                    }
                }
            }
        }

        // Tabs
        TabRow(
            selectedTabIndex = selectedTab,
            containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.3f),
            contentColor = Gold
        ) {
            Tab(selected = selectedTab == 0, onClick = { selectedTab = 0 }) {
                Text(text = "الاشتراك", modifier = Modifier.padding(14.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }) {
                Text(text = "الدردشة", modifier = Modifier.padding(14.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }) {
                Text(text = "الفواتير", modifier = Modifier.padding(14.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }

        if (isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Gold)
            }
        } else {
            errorMessage?.let {
                Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Text(text = it, color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.Bold)
                }
            } ?: run {
                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    when (selectedTab) {
                        0 -> SubscriptionTab(subscriber = subscriber, onRenew = { loadData() })
                        1 -> ChatScreen(sessionManager = sessionManager)
                        2 -> BillsTab(bills = bills)
                    }
                }
            }
        }
    }
}

@Composable
fun SubscriptionTab(subscriber: Subscriber?, onRenew: () -> Unit) {
    if (subscriber == null) return
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var isRenewing by remember { mutableStateOf(false) }
    var renewalMessage by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            // Status Card with Glow
            val isActive = subscriber.status == "active"
            val glowColor = if (isActive) Color(0xFF10B981) else Color(0xFFEF4444)
            
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumGlowCard(glowColor.copy(alpha = 0.25f))
                    .padding(20.dp)
            ) {
                Column {
                    Text(
                        text = if (isActive) "الاشتراك نشط ✔" else "الاشتراك منتهي الصلاحية ⚠️",
                        color = glowColor,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "يوزر الاشتراك: ${subscriber.username}",
                        color = Color.White,
                        fontSize = 14.sp
                    )
                    Text(
                        text = "نوع الاتصال: " + if (subscriber.connection_type == "pppoe") "خط منزلي PPPoE" else "شبكة لاسلكية Hotspot",
                        color = TextGray,
                        fontSize = 13.sp
                    )
                }
            }
        }

        item {
            // Details Card
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(20.dp)
            ) {
                Column {
                    Text(
                        text = "تفاصيل الحساب",
                        color = Gold,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(bottom = 12.dp)
                    )

                    DetailRow(label = "الباقة الحالية", value = subscriber.plan_name ?: "بدون باقة")
                    DetailRow(label = "تاريخ الانتهاء", value = subscriber.expiry_date ?: "غير محدد")
                    DetailRow(label = "سعر الباقة", value = "${(subscriber.price ?: 0f).toInt().toLocaleString()} ل.س")
                    DetailRow(
                        label = "الديون المستحقة",
                        value = "${(subscriber.remaining_debt ?: 0f).toInt().toLocaleString()} ل.س",
                        valueColor = if ((subscriber.remaining_debt ?: 0f) > 0) Color(0xFFEF4444) else Color(0xFF10B981)
                    )
                    DetailRow(
                        label = "رصيد المحفظة",
                        value = "${(subscriber.wallet_balance ?: 0f).toInt().toLocaleString()} ل.س",
                        valueColor = Color(0xFF10B981)
                    )
                }
            }
        }

        item {
            // Data Usage Card
            val totalBytes = (subscriber.total_bytes_in ?: 0L) + (subscriber.total_bytes_out ?: 0L)
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(20.dp)
            ) {
                Column {
                    Text(
                        text = "استهلاك البيانات",
                        color = Gold,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(bottom = 12.dp)
                    )

                    DetailRow(label = "إجمالي البيانات المستهلكة", value = formatBytes(totalBytes))
                    DetailRow(label = "حجم التحميل (Download)", value = formatBytes(subscriber.total_bytes_out), valueColor = Color(0xFF10B981))
                    DetailRow(label = "حجم الرفع (Upload)", value = formatBytes(subscriber.total_bytes_in), valueColor = Color(0xFF38BDF8))
                }
            }
        }

        item {
            // Self Renewal Card
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(20.dp)
            ) {
                Column {
                    Text(
                        text = "التجديد التلقائي",
                        color = Gold,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(bottom = 8.dp)
                    )
                    Text(
                        text = "يمكنك تجديد اشتراكك مباشرة من رصيد المحفظة الخاص بك في حال توفر رصيد كافٍ.",
                        color = TextGray,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(bottom = 16.dp)
                    )

                    renewalMessage?.let {
                        Text(
                            text = it,
                            color = if (it.contains("نجاح")) Color(0xFF10B981) else Color(0xFFEF4444),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp)
                        )
                    }

                    Button(
                        onClick = {
                            isRenewing = true
                            renewalMessage = null
                            scope.launch {
                                try {
                                    val api = NetworkClient.getApiService(context)
                                    val response = api.renewSubscription()
                                    if (response.isSuccessful && response.body() != null) {
                                        val body = response.body()!!
                                        if (body.success) {
                                            renewalMessage = "✅ تم تجديد الاشتراك بنجاح!"
                                            onRenew()
                                        } else {
                                            renewalMessage = "❌ " + (body.error ?: "رصيد المحفظة غير كافٍ")
                                        }
                                    } else {
                                        renewalMessage = "❌ فشل التجديد: رصيد غير كافٍ"
                                    }
                                } catch (e: Exception) {
                                    renewalMessage = "❌ فشل الاتصال بالخادم"
                                    e.printStackTrace()
                                } finally {
                                    isRenewing = false
                                }
                            }
                        },
                        enabled = !isRenewing,
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .premiumButton()
                    ) {
                        if (isRenewing) {
                            CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(24.dp))
                        } else {
                            Text(text = "تجديد الاشتراك الآن 🔄", color = Color.Black, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun BillsTab(bills: List<Bill>) {
    if (bills.isEmpty()) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Text(text = "لا توجد فواتير مسجلة.", color = TextGray)
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        items(bills) { bill ->
            val isPaid = bill.status == "paid"
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "فاتورة بقيمة: ${bill.amount.toInt().toLocaleString()} ل.س",
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp
                        )
                        Text(
                            text = "تاريخ: ${bill.created_at.substringBefore("T")}",
                            color = TextGray,
                            fontSize = 11.sp
                        )
                    }

                    Box(
                        modifier = Modifier
                            .background(
                                if (isPaid) Color(0xFF10B981).copy(alpha = 0.15f) else Color(0xFFEF4444).copy(alpha = 0.15f),
                                RoundedCornerShape(8.dp)
                            )
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = if (isPaid) "مدفوعة" else "غير مدفوعة",
                            color = if (isPaid) Color(0xFF10B981) else Color(0xFFEF4444),
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun DetailRow(label: String, value: String, valueColor: Color = Color.White) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(text = label, color = TextGray, fontSize = 14.sp)
        Text(text = value, color = valueColor, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    }
}
