package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
import kotlinx.coroutines.launch
import net.ghazlan.app.api.PaymentRequest
import net.ghazlan.app.api.Subscriber
import net.ghazlan.app.api.PaymentRequestPayload
import net.ghazlan.app.api.TransferPayload
import net.ghazlan.app.ui.theme.*
import net.ghazlan.app.utils.NetworkClient
import net.ghazlan.app.utils.SessionManager
import net.ghazlan.app.utils.toLocaleString
import net.ghazlan.app.utils.formatBytes

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AgentDashboard(
    sessionManager: SessionManager,
    onLogout: () -> Unit
) {
    var selectedTab by remember { mutableStateOf(0) }
    var balance by remember { mutableStateOf(sessionManager.walletBalance) }
    var paymentRequests by remember { mutableStateOf<List<PaymentRequest>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var isOffline by remember { mutableStateOf(false) }
    var showBroadcast by remember {
        mutableStateOf(
            sessionManager.broadcastActive == 1 &&
            (sessionManager.broadcastTarget == "all" || sessionManager.broadcastTarget == "agents") &&
            sessionManager.broadcastMessage != null &&
            sessionManager.broadcastMessage != sessionManager.dismissedBroadcast
        )
    }
    
    // Dialog control states
    var showTopupDialog by remember { mutableStateOf(false) }
    var showTransferDialog by remember { mutableStateOf(false) }
    var showRenewDialog by remember { mutableStateOf(false) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    val loadData = {
        isLoading = true
        errorMessage = null
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                
                // 1. Refresh profile info
                val meResponse = api.getMe()
                if (meResponse.isSuccessful && meResponse.body() != null) {
                    val user = meResponse.body()!!.user
                    balance = user.wallet_balance
                    sessionManager.walletBalance = user.wallet_balance
                    isOffline = false
                    
                    // Save profile cache
                    try {
                        val gson = com.google.gson.Gson()
                        sessionManager.cachedAgentProfile = gson.toJson(user)
                    } catch (ex: Exception) {
                        ex.printStackTrace()
                    }
                } else {
                    tryLoadAgentProfileCache(sessionManager) { user ->
                        balance = user.wallet_balance
                        sessionManager.walletBalance = user.wallet_balance
                        isOffline = true
                    }
                }
                
                // 2. Fetch payment requests
                val prResponse = api.getPaymentRequests()
                if (prResponse.isSuccessful && prResponse.body() != null) {
                    paymentRequests = prResponse.body()!!.requests
                    isOffline = false
                    
                    // Save requests cache
                    try {
                        val gson = com.google.gson.Gson()
                        sessionManager.cachedPaymentRequests = gson.toJson(prResponse.body()!!.requests)
                    } catch (ex: Exception) {
                        ex.printStackTrace()
                    }
                } else {
                    tryLoadAgentRequestsCache(sessionManager) { requests ->
                        paymentRequests = requests
                        isOffline = true
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
                var loaded = false
                tryLoadAgentProfileCache(sessionManager) { user ->
                    balance = user.wallet_balance
                    sessionManager.walletBalance = user.wallet_balance
                    isOffline = true
                    loaded = true
                }
                tryLoadAgentRequestsCache(sessionManager) { requests ->
                    paymentRequests = requests
                    isOffline = true
                    loaded = true
                }
                if (!loaded) {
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
                .shadow(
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
                        text = "بوابة الوكيل",
                        color = Gold,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Black
                    )
                    Text(
                        text = sessionManager.userFullName ?: "",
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
            tabs = listOf("المحفظة", "المشتركون", "الدعم"),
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
                            .height(180.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .shimmer()
                    )
                }
                item {
                    Box(
                        modifier = Modifier
                            .width(150.dp)
                            .height(24.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .shimmer()
                    )
                }
                items(2) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(80.dp)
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
                        0 -> WalletTab(
                            balance = balance,
                            paymentRequests = paymentRequests,
                            onTopupClick = { showTopupDialog = true },
                            onTransferClick = { showTransferDialog = true },
                            onRenewClick = { showRenewDialog = true }
                        )
                        1 -> SubscribersSearchTab()
                        2 -> ChatScreen(sessionManager = sessionManager)
                    }
                }
            }
        }
    }

    // Dialogs
    if (showTopupDialog) {
        TopupDialog(
            onDismiss = { showTopupDialog = false },
            onSuccess = {
                showTopupDialog = false
                loadData()
            }
        )
    }

    if (showTransferDialog) {
        TransferDialog(
            onDismiss = { showTransferDialog = false },
            onSuccess = {
                showTransferDialog = false
                loadData()
            }
        )
    }

    if (showRenewDialog) {
        RenewDialog(
            onDismiss = { showRenewDialog = false },
            onSuccess = {
                showRenewDialog = false
                loadData()
            }
        )
    }
}

@Composable
fun WalletTab(
    balance: Float,
    paymentRequests: List<PaymentRequest>,
    onTopupClick: () -> Unit,
    onTransferClick: () -> Unit,
    onRenewClick: () -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            // Balance Card with Glassmorphism
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumGlowCard(Gold.copy(alpha = 0.2f))
                    .padding(20.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(text = "رصيد المحفظة الحالي", color = TextGray, fontSize = 13.sp)
                    Spacer(modifier = Modifier.height(4.dp))
                    AnimatedCounterText(
                        targetValue = balance.toInt(),
                        style = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.Black),
                        color = Color(0xFF10B981),
                        suffix = " ل.س"
                    )
                    
                    Spacer(modifier = Modifier.height(20.dp))
                    
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        PremiumButton(
                            onClick = onRenewClick,
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                        ) {
                            Text(text = "تجديد لمشترك 🔄", color = Color.Black, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        
                        Button(
                            onClick = onTopupClick,
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color.White.copy(alpha = 0.05f)),
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                                .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(14.dp))
                        ) {
                            Text(text = "طلب رصيد 💰", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    Button(
                        onClick = onTransferClick,
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.White.copy(alpha = 0.05f)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(46.dp)
                            .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(14.dp))
                    ) {
                        Text(text = "تحويل لوكيل فرعي 👥", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        item {
            Text(
                text = "طلبات الشحن الأخيرة",
                color = Gold,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(top = 8.dp)
            )
        }

        if (paymentRequests.isEmpty()) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .premiumCard()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "لا توجد طلبات شحن معلقة.", color = TextGray)
                }
            }
        } else {
            items(paymentRequests) { pr ->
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
                                text = pr.subscriber_name,
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                            Text(
                                text = "المبلغ: ${pr.amount.toInt().toLocaleString()} ل.س",
                                color = TextGray,
                                fontSize = 12.sp
                            )
                        }

                        Box(
                            modifier = Modifier
                                .background(
                                    when (pr.status) {
                                        "approved" -> Color(0xFF10B981).copy(alpha = 0.15f)
                                        "rejected" -> Color(0xFFEF4444).copy(alpha = 0.15f)
                                        else -> Gold.copy(alpha = 0.15f)
                                    },
                                    RoundedCornerShape(8.dp)
                                )
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = when (pr.status) {
                                    "approved" -> "مقبول"
                                    "rejected" -> "مرفوض"
                                    else -> "قيد الانتظار"
                                },
                                color = when (pr.status) {
                                    "approved" -> Color(0xFF10B981)
                                    "rejected" -> Color(0xFFEF4444)
                                    else -> Gold
                                },
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SubscribersSearchTab() {
    var queryStr by remember { mutableStateOf("") }
    var subscribers by remember { mutableStateOf<List<Subscriber>>(emptyList()) }
    var isSearching by remember { mutableStateOf(false) }
    var searchError by remember { mutableStateOf<String?>(null) }
    
    // Dialog control states for payment
    var showPaymentDialog by remember { mutableStateOf(false) }
    var selectedSubscriberForPayment by remember { mutableStateOf<Subscriber?>(null) }

    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        PremiumTextField(
            value = queryStr,
            onValueChange = { queryStr = it },
            label = "البحث",
            placeholder = "بحث عن مشترك بالاسم أو يوزر الاشتراك...",
            trailingIcon = {
                IconButton(onClick = {
                    if (queryStr.isBlank()) return@IconButton
                    isSearching = true
                    searchError = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val response = api.searchSubscribers(queryStr.trim())
                            if (response.isSuccessful && response.body() != null) {
                                subscribers = response.body()!!.subscribers
                            } else {
                                searchError = "تعذر الحصول على نتائج"
                            }
                        } catch (e: Exception) {
                            searchError = "فشل الاتصال بالخادم"
                        } finally {
                            isSearching = false
                        }
                    }
                }) {
                    Icon(imageVector = Icons.Filled.Search, contentDescription = "بحث", tint = Gold)
                }
            },
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(16.dp))

        if (isSearching) {
            Box(modifier = Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Gold)
            }
        } else if (searchError != null) {
            Box(modifier = Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                Text(text = searchError!!, color = Color(0xFFEF4444), fontWeight = FontWeight.Bold)
            }
        } else if (subscribers.isEmpty()) {
            Box(modifier = Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                Text(text = "اكتب كلمة البحث واضغط على أيقونة البحث.", color = TextGray)
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f).fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(subscribers) { sub ->
                    val isActive = sub.status == "active"
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .premiumCard()
                            .padding(16.dp)
                    ) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = sub.fullname ?: sub.username,
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp
                                )
                                Box(
                                    modifier = Modifier
                                        .background(
                                            if (isActive) Color(0xFF10B981).copy(alpha = 0.15f) else Color(0xFFEF4444).copy(alpha = 0.15f),
                                            RoundedCornerShape(8.dp)
                                        )
                                        .padding(horizontal = 8.dp, vertical = 4.dp)
                                ) {
                                    Text(
                                        text = if (isActive) "نشط" else "منتهي",
                                        color = if (isActive) Color(0xFF10B981) else Color(0xFFEF4444),
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 11.sp
                                    )
                                }
                            }
                            
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(text = "يوزر الاشتراك: ${sub.username}", color = TextGray, fontSize = 12.sp)
                            Text(text = "الباقة الحالية: ${sub.plan_name ?: "بدون باقة"}", color = TextGray, fontSize = 12.sp)
                            Text(text = "تاريخ الانتهاء: ${sub.expiry_date ?: "غير محدد"}", color = TextGray, fontSize = 12.sp)
                            val totalBytes = (sub.total_bytes_in ?: 0L) + (sub.total_bytes_out ?: 0L)
                            Text(text = "استهلاك البيانات: ${formatBytes(totalBytes)}", color = Gold, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            
                            Spacer(modifier = Modifier.height(12.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Button(
                                    onClick = {
                                        selectedSubscriberForPayment = sub
                                        showPaymentDialog = true
                                    },
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = Gold),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(38.dp)
                                ) {
                                    Text(text = "دفع / تجديد 💰", color = Color.Black, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showPaymentDialog && selectedSubscriberForPayment != null) {
        AgentPaymentDialog(
            subscriber = selectedSubscriberForPayment!!,
            onDismiss = {
                showPaymentDialog = false
                selectedSubscriberForPayment = null
            },
            onSuccess = {
                showPaymentDialog = false
                selectedSubscriberForPayment = null
            }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TopupDialog(onDismiss: () -> Unit, onSuccess: () -> Unit) {
    var name by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var isSending by remember { mutableStateOf(false) }
    var errMsg by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("طلب شحن رصيد", fontWeight = FontWeight.Bold, color = Gold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(text = "قم بتقديم طلب شحن رصيد للمحفظة للعميل أو لحسابك الشخصي بانتظار موافقة المدير.", fontSize = 12.sp, color = TextGray)
                
                PremiumTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = "اسم المشترك أو الوصف",
                    modifier = Modifier.fillMaxWidth()
                )
                
                PremiumTextField(
                    value = amount,
                    onValueChange = { amount = it },
                    label = "المبلغ المطلوب (ل.س)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            PremiumButton(
                onClick = {
                    if (name.isBlank() || amount.isBlank()) {
                        errMsg = "يرجى تعبئة الحقول كاملة"
                        return@PremiumButton
                    }
                    isSending = true
                    errMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val res = api.createPaymentRequest(PaymentRequestPayload(name.trim(), amount.toDouble()))
                            if (res.isSuccessful && res.body()?.success == true) {
                                onSuccess()
                            } else {
                                errMsg = "فشل إرسال الطلب: " + (res.body()?.error ?: "خطأ غير معروف")
                            }
                        } catch (e: Exception) {
                            errMsg = "خطأ في الاتصال بالخادم"
                        } finally {
                            isSending = false
                        }
                    }
                },
                enabled = !isSending,
                modifier = Modifier.height(44.dp)
            ) {
                if (isSending) CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                else Text("إرسال الطلب", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء", color = Color.Gray) }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TransferDialog(onDismiss: () -> Unit, onSuccess: () -> Unit) {
    var subagentId by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var isSending by remember { mutableStateOf(false) }
    var errMsg by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تحويل رصيد", fontWeight = FontWeight.Bold, color = Gold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(text = "قم بتحويل رصيد من محفظتك إلى وكيل فرعي بشكل مباشر.", fontSize = 12.sp, color = TextGray)
                
                PremiumTextField(
                    value = subagentId,
                    onValueChange = { subagentId = it },
                    label = "معرف الوكيل الفرعي (ID)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                
                PremiumTextField(
                    value = amount,
                    onValueChange = { amount = it },
                    label = "المبلغ المراد تحويله (ل.س)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            PremiumButton(
                onClick = {
                    val targetId = subagentId.toIntOrNull()
                    val valAmount = amount.toDoubleOrNull()
                    if (targetId == null || valAmount == null) {
                        errMsg = "يرجى إدخال قيم عددية صالحة"
                        return@PremiumButton
                    }
                    isSending = true
                    errMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val res = api.transferBalance(TransferPayload(targetId, valAmount))
                            if (res.isSuccessful) {
                                onSuccess()
                            } else {
                                errMsg = "فشل التحويل: رصيد غير كافٍ"
                            }
                        } catch (e: Exception) {
                            errMsg = "خطأ في الاتصال بالخادم"
                        } finally {
                            isSending = false
                        }
                    }
                },
                enabled = !isSending,
                modifier = Modifier.height(44.dp)
            ) {
                if (isSending) CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                else Text("تحويل الرصيد", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء", color = Color.Gray) }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RenewDialog(onDismiss: () -> Unit, onSuccess: () -> Unit) {
    var username by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var isSending by remember { mutableStateOf(false) }
    var errMsg by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تجديد باقة عميل", fontWeight = FontWeight.Bold, color = Gold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(text = "قم بتقديم طلب تجديد باقة العميل. سيتم إرسال الطلب للموافقة وخصم المبلغ من رصيدك.", fontSize = 12.sp, color = TextGray)
                
                PremiumTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = "اسم المستخدم (يوزر المشترك)",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = amount,
                    onValueChange = { amount = it },
                    label = "سعر الباقة المراد دفعها (ل.س)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            PremiumButton(
                onClick = {
                    val valAmount = amount.toDoubleOrNull()
                    if (username.isBlank() || valAmount == null || valAmount <= 0.0) {
                        errMsg = "الرجاء إدخال اسم مستخدم ومبلغ صحيح"
                        return@PremiumButton
                    }
                    isSending = true
                    errMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val res = api.createPaymentRequest(PaymentRequestPayload(username.trim(), valAmount))
                            if (res.isSuccessful && res.body()?.success == true) {
                                onSuccess()
                            } else {
                                errMsg = "فشل التجديد: " + (res.body()?.error ?: "خطأ غير معروف")
                            }
                        } catch (e: Exception) {
                            errMsg = "خطأ في الاتصال بالخادم"
                        } finally {
                            isSending = false
                        }
                    }
                },
                enabled = !isSending,
                modifier = Modifier.height(44.dp)
            ) {
                if (isSending) CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                else Text("تجديد الاشتراك", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء", color = Color.Gray) }
        }
    )
}

// Dialog for paying directly from subscriber search results
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AgentPaymentDialog(
    subscriber: Subscriber,
    onDismiss: () -> Unit,
    onSuccess: () -> Unit
) {
    var amount by remember { mutableStateOf(subscriber.price?.toString() ?: "") }
    var isSending by remember { mutableStateOf(false) }
    var errMsg by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تقديم طلب دفع / شحن", fontWeight = FontWeight.Bold, color = Gold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "تقديم طلب دفع للمشترك: ${subscriber.fullname ?: subscriber.username}",
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Text(
                    text = "الباقة الحالية: ${subscriber.plan_name ?: "باقة افتراضية"} (${subscriber.price?.toInt()?.toLocaleString() ?: 0} ل.س)",
                    fontSize = 12.sp,
                    color = TextGray
                )
                if ((subscriber.remaining_debt ?: 0f) > 0f) {
                    Text(
                        text = "الديون المستحقة: ${subscriber.remaining_debt?.toInt()?.toLocaleString()} ل.س",
                        fontSize = 12.sp,
                        color = Color(0xFFEF4444),
                        fontWeight = FontWeight.Bold
                    )
                }

                PremiumTextField(
                    value = amount,
                    onValueChange = { amount = it },
                    label = "المبلغ المراد دفعه (ل.س)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            PremiumButton(
                onClick = {
                    val valAmount = amount.toDoubleOrNull()
                    if (valAmount == null || valAmount <= 0.0) {
                        errMsg = "يرجى إدخال مبلغ صحيح أكبر من صفر"
                        return@PremiumButton
                    }
                    isSending = true
                    errMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val res = api.createPaymentRequest(PaymentRequestPayload(subscriber.username, valAmount))
                            if (res.isSuccessful && res.body()?.success == true) {
                                onSuccess()
                            } else {
                                errMsg = "فشل إرسال الطلب: " + (res.body()?.error ?: "خطأ غير معروف")
                            }
                        } catch (e: Exception) {
                            errMsg = "خطأ في الاتصال بالخادم"
                        } finally {
                            isSending = false
                        }
                    }
                },
                enabled = !isSending,
                modifier = Modifier.height(44.dp)
            ) {
                if (isSending) CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                else Text("تأكيد وإرسال الطلب", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء", color = Color.Gray) }
        }
    )
}

private fun tryLoadAgentProfileCache(
    sessionManager: SessionManager,
    onLoaded: (net.ghazlan.app.api.User) -> Unit
): Boolean {
    val cachedJson = sessionManager.cachedAgentProfile ?: return false
    return try {
        val gson = com.google.gson.Gson()
        val user = gson.fromJson(cachedJson, net.ghazlan.app.api.User::class.java)
        onLoaded(user)
        true
    } catch (e: Exception) {
        e.printStackTrace()
        false
    }
}

private fun tryLoadAgentRequestsCache(
    sessionManager: SessionManager,
    onLoaded: (List<PaymentRequest>) -> Unit
): Boolean {
    val cachedJson = sessionManager.cachedPaymentRequests ?: return false
    return try {
        val gson = com.google.gson.Gson()
        val listType = object : com.google.gson.reflect.TypeToken<List<PaymentRequest>>() {}.type
        val list = gson.fromJson<List<PaymentRequest>>(cachedJson, listType)
        onLoaded(list)
        true
    } catch (e: Exception) {
        e.printStackTrace()
        false
    }
}
