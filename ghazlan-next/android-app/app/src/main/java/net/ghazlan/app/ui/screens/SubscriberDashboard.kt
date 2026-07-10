package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ExitToApp
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Clear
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
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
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
    var isOffline by remember { mutableStateOf(false) }
    var showBroadcast by remember {
        mutableStateOf(
            sessionManager.broadcastActive == 1 &&
            (sessionManager.broadcastTarget == "all" || sessionManager.broadcastTarget == "subscribers") &&
            sessionManager.broadcastMessage != null &&
            sessionManager.broadcastMessage != sessionManager.dismissedBroadcast
        )
    }
    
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
                    isOffline = false
                    
                    // Save to local cache
                    try {
                        val gson = com.google.gson.Gson()
                        sessionManager.cachedSubscriberMe = gson.toJson(response.body())
                    } catch (ex: Exception) {
                        ex.printStackTrace()
                    }
                } else {
                    val cacheLoaded = tryLoadSubscriberCache(sessionManager) { sub, billsList ->
                        subscriber = sub
                        bills = billsList
                        isOffline = true
                    }
                    if (!cacheLoaded) {
                        errorMessage = "فشل جلب بيانات الاشتراك"
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
                val cacheLoaded = tryLoadSubscriberCache(sessionManager) { sub, billsList ->
                    subscriber = sub
                    bills = billsList
                    isOffline = true
                }
                if (!cacheLoaded) {
                    errorMessage = "تعذر الاتصال بالشبكة ولا تتوفر بيانات محفوظة"
                }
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
            .liquidGlassBackground()
    ) {
        // App Header
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .
                shadow(
                    elevation = 10.dp,
                    shape = RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp),
                    ambientColor = Gold.copy(alpha = 0.15f),
                    spotColor = Gold.copy(alpha = 0.25f)
                )
                .background(
                    Color(0xFF111827).copy(alpha = 0.75f),
                    RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp)
                )
                .border(
                    width = 1.dp,
                    brush = GlassBorderBrush,
                    shape = RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp)
                )
                .statusBarsPadding()
                .padding(horizontal = 20.dp, vertical = 16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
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
                        val token = sessionManager.fcmToken
                        if (token != null) {
                            scope.launch(kotlinx.coroutines.Dispatchers.IO) {
                                try {
                                    val api = NetworkClient.getApiService(context)
                                    api.unregisterDeviceToken(mapOf("token" to token))
                                } catch (e: Exception) {
                                    e.printStackTrace()
                                }
                            }
                        }
                        sessionManager.logout()
                        onLogout()
                    }) {
                        Icon(imageVector = Icons.Filled.ExitToApp, contentDescription = "خروج", tint = Color.Red)
                    }
                }
            }
        }

        if (isOffline) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFFD4AF37))
                    .padding(vertical = 6.dp, horizontal = 16.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "⚠️ تصفح أوفلاين: تعذر الاتصال بالشبكة. يتم عرض النسخة المحفوظة.",
                    color = Color(0xFF0F172A),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center
                )
            }
        }

        if (showBroadcast && sessionManager.broadcastTitle != null && sessionManager.broadcastMessage != null) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF1E293B))
                    .border(width = 1.dp, color = Gold.copy(alpha = 0.5f))
                    .padding(vertical = 8.dp, horizontal = 16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = sessionManager.broadcastTitle ?: "",
                            color = Gold,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Right
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = sessionManager.broadcastMessage ?: "",
                            color = Color.White,
                            fontSize = 12.sp,
                            textAlign = TextAlign.Right
                        )
                    }
                    IconButton(
                        onClick = {
                            sessionManager.dismissedBroadcast = sessionManager.broadcastMessage
                            showBroadcast = false
                        },
                        modifier = Modifier.size(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Clear,
                            contentDescription = "إغلاق",
                            tint = Color.Gray,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }
            }
        }

        // Tabs
        GlassSegmentedTabRow(
            selectedTabIndex = selectedTab,
            tabs = listOf("الاشتراك", "الدردشة", "الفواتير"),
            onTabSelected = { selectedTab = it }
        )

        if (isLoading) {
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(110.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .shimmer()
                    )
                }
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(200.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .shimmer()
                    )
                }
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(130.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .shimmer()
                    )
                }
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
            // Status Card with Glow & Circular Expiry Gauge
            val daysRemaining = getRemainingDays(subscriber.expiry_date)
            val isActive = subscriber.status == "active"
            val glowColor = if (isActive) Color(0xFF10B981) else Color(0xFFEF4444)
            
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumGlowCard(glowColor.copy(alpha = 0.25f))
                    .padding(16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (isActive) "الاشتراك نشط ✔" else "الاشتراك منتهي الصلاحية ⚠️",
                            color = glowColor,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "يوزر الاشتراك: ${subscriber.username}",
                            color = Color.White,
                            fontSize = 13.sp
                        )
                        Text(
                            text = "نوع الاتصال: " + if (subscriber.connection_type == "pppoe") "خط منزلي PPPoE" else "شبكة لاسلكية Hotspot",
                            color = TextGray,
                            fontSize = 12.sp
                        )
                    }
                    
                    Spacer(modifier = Modifier.width(12.dp))
                    
                    CircularExpiryGauge(
                        daysRemaining = daysRemaining,
                        modifier = Modifier.size(100.dp)
                    )
                }
            }
        }

        item {
            // Details Card with Rolling Counter Text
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
                    
                    DetailRowWithContent(label = "سعر الباقة") {
                        AnimatedCounterText(
                            targetValue = (subscriber.price ?: 0f).toInt(),
                            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Bold),
                            color = Color.White,
                            suffix = " ل.س"
                        )
                    }
                    
                    DetailRowWithContent(label = "الديون المستحقة") {
                        val debtVal = (subscriber.remaining_debt ?: 0f).toInt()
                        AnimatedCounterText(
                            targetValue = debtVal,
                            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Bold),
                            color = if (debtVal > 0) Color(0xFFEF4444) else Color(0xFF10B981),
                            suffix = " ل.س"
                        )
                    }
                    
                    DetailRowWithContent(label = "رصيد المحفظة") {
                        AnimatedCounterText(
                            targetValue = (subscriber.wallet_balance ?: 0f).toInt(),
                            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Bold),
                            color = Color(0xFF10B981),
                            suffix = " ل.س"
                        )
                    }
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

                    PremiumButton(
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
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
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

@Composable
fun DetailRowWithContent(label: String, content: @Composable () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(text = label, color = TextGray, fontSize = 14.sp)
        content()
    }
}

private fun getRemainingDays(expiryDateStr: String?): Int {
    if (expiryDateStr.isNullOrBlank()) return 0
    return try {
        val sdf = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
        val expiryDate = sdf.parse(expiryDateStr.substringBefore("T")) ?: return 0
        val currentDate = java.util.Date()
        val diff = expiryDate.time - currentDate.time
        val days = (diff / (1000 * 60 * 60 * 24)).toInt()
        if (days < 0) 0 else days
    } catch (e: Exception) {
        0
    }
}

private fun tryLoadSubscriberCache(
    sessionManager: SessionManager,
    onLoaded: (Subscriber, List<Bill>) -> Unit
): Boolean {
    val cachedJson = sessionManager.cachedSubscriberMe ?: return false
    return try {
        val gson = com.google.gson.Gson()
        val cache = gson.fromJson(cachedJson, net.ghazlan.app.api.SubscriberMeResponse::class.java)
        onLoaded(cache.subscriber, cache.bills)
        true
    } catch (e: Exception) {
        e.printStackTrace()
        false
    }
}
