package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.draw.shadow
import android.content.Intent
import android.net.Uri
import kotlinx.coroutines.launch
import net.ghazlan.app.api.*
import net.ghazlan.app.ui.theme.*
import net.ghazlan.app.utils.NetworkClient
import net.ghazlan.app.utils.SessionManager
import net.ghazlan.app.utils.toLocaleString
import net.ghazlan.app.utils.formatBytes

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminDashboard(
    sessionManager: SessionManager,
    onLogout: () -> Unit
) {
    var selectedTab by remember { mutableStateOf(0) }
    var financialSummary by remember { mutableStateOf<FinancialSummaryResponse?>(null) }
    var paymentRequests by remember { mutableStateOf<List<PaymentRequest>>(emptyList()) }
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
                
                // 1. Fetch Financial Summary
                val finResponse = api.getFinancialSummary()
                if (finResponse.isSuccessful && finResponse.body() != null) {
                    financialSummary = finResponse.body()
                }

                // 2. Fetch Pending Agent Requests
                val prResponse = api.getPaymentRequests()
                if (prResponse.isSuccessful && prResponse.body() != null) {
                    paymentRequests = prResponse.body()!!.requests.filter { it.status == "pending" }
                }
            } catch (e: Exception) {
                errorMessage = "خطأ في الاتصال بالسيرفر. يرجى التحقق من الشبكة."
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
                        text = if (sessionManager.userRole == "employee") "غزلان نت - لوحة الموظف" else "غزلان نت - لوحة المدير",
                        color = Gold,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Black
                    )
                    Text(
                        text = "مرحباً، ${sessionManager.userFullName ?: if (sessionManager.userRole == "employee") "الموظف" else "المدير"}",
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

        // Tabs
        GlassSegmentedTabRow(
            selectedTabIndex = selectedTab,
            tabs = listOf("المالية", "المشتركون", "الشبكة والتحكم", "إعلانات ودعم"),
            onTabSelected = { selectedTab = it }
        )

        if (isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Gold)
            }
        } else {
            errorMessage?.let {
                Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(text = it, color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(onClick = { loadData() }) {
                            Text(text = "إعادة المحاولة")
                        }
                    }
                }
            } ?: run {
                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    when (selectedTab) {
                        0 -> FinancialTab(financialSummary, paymentRequests, onRefresh = { loadData() })
                        1 -> AdminSubscribersTab()
                        2 -> AdminMikroTikTab()
                        3 -> AdminSupportTab()
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------
// Tab 0: Financial Reports & Approvals
// ---------------------------------------------------------
@Composable
fun FinancialTab(
    summary: FinancialSummaryResponse?,
    paymentRequests: List<PaymentRequest>,
    onRefresh: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text(
                text = "📊 الملخص المالي للشبكة",
                color = Color.White,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold
            )
        }

        item {
            // Stats Grid with premium styles
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    // Sales Today
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .premiumCard()
                            .padding(16.dp)
                    ) {
                        Column {
                            Text(text = "مبيعات اليوم", color = TextGray, fontSize = 12.sp)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "${(summary?.sales_today ?: 0f).toInt().toLocaleString()} ل.س",
                                color = Color(0xFF10B981),
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    // Sales Month
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .premiumCard()
                            .padding(16.dp)
                    ) {
                        Column {
                            Text(text = "مبيعات الشهر", color = TextGray, fontSize = 12.sp)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "${(summary?.sales_month ?: 0f).toInt().toLocaleString()} ل.س",
                                color = Gold,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    // Total Agents Balance
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .premiumCard()
                            .padding(16.dp)
                    ) {
                        Column {
                            Text(text = "أرصدة الوكلاء", color = TextGray, fontSize = 12.sp)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "${(summary?.total_agents_balance ?: 0f).toInt().toLocaleString()} ل.س",
                                color = Color.White,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    // Total Subscribers Debt
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .premiumCard()
                            .padding(16.dp)
                    ) {
                        Column {
                            Text(text = "ديون المشتركين", color = TextGray, fontSize = 12.sp)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "${(summary?.total_subscribers_debt ?: 0f).toInt().toLocaleString()} ل.س",
                                color = Color(0xFFEF4444),
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        item {
            // Secondary Stats
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceAround
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(text = "إجمالي المشتركين", color = TextGray, fontSize = 11.sp)
                        Text(text = "${summary?.total_subscribers ?: 0}", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(text = "المشتركون النشطون", color = TextGray, fontSize = 11.sp)
                        Text(text = "${summary?.active_subscribers ?: 0}", color = Color(0xFF10B981), fontSize = 16.sp, fontWeight = FontWeight.Bold)
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(text = "طلبات الشحن المعلقة", color = TextGray, fontSize = 11.sp)
                        Text(text = "${summary?.pending_payment_requests ?: 0}", color = Gold, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        item {
            Text(
                text = "💰 طلبات شحن أرصدة الوكلاء المعلقة",
                color = Color.White,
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
                    Text(text = "لا توجد طلبات معلقة حالياً.", color = TextGray, fontSize = 13.sp)
                }
            }
        } else {
            items(paymentRequests) { req ->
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
                            Column {
                                Text(text = "الوكيل: ${req.subscriber_name}", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Text(text = "تاريخ الطلب: ${req.created_at.substringBefore("T")}", color = TextGray, fontSize = 11.sp)
                            }
                            Text(
                                text = "${req.amount.toInt().toLocaleString()} ل.س",
                                color = Gold,
                                fontWeight = FontWeight.Black,
                                fontSize = 16.sp
                            )
                        }
                        
                        Spacer(modifier = Modifier.height(12.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = {
                                    scope.launch {
                                        try {
                                            val api = NetworkClient.getApiService(context)
                                            api.approvePaymentRequest(req.id)
                                        } catch (e: Exception) {
                                            e.printStackTrace()
                                        } finally {
                                            onRefresh()
                                        }
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF10B981)),
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Text(text = "موافقة", color = Color.Black, fontWeight = FontWeight.Bold)
                            }

                            Button(
                                onClick = {
                                    scope.launch {
                                        try {
                                            val api = NetworkClient.getApiService(context)
                                            api.rejectPaymentRequest(req.id)
                                        } catch (e: Exception) {
                                            e.printStackTrace()
                                        } finally {
                                            onRefresh()
                                        }
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444)),
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Text(text = "رفض", color = Color.White, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------
// Tab 1: Admin Subscribers Management (Add / Search)
// ---------------------------------------------------------
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminSubscribersTab() {
    var searchQuery by remember { mutableStateOf("") }
    var subscribersList by remember { mutableStateOf<List<Subscriber>>(emptyList()) }
    var plansList by remember { mutableStateOf<List<Plan>>(emptyList()) }
    var serversList by remember { mutableStateOf<List<MikroTikServer>>(emptyList()) }
    var isLoading by remember { mutableStateOf(false) }
    var showAddDialog by remember { mutableStateOf(false) }
    var selectedSubscriberDetails by remember { mutableStateOf<Subscriber?>(null) }
    var subscriberToEdit by remember { mutableStateOf<Subscriber?>(null) }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val fetchSubscribers = { query: String ->
        isLoading = true
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.searchSubscribers(query)
                if (response.isSuccessful && response.body() != null) {
                    subscribersList = response.body()!!.subscribers
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(Unit) {
        fetchSubscribers("")
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val plansResponse = api.getPlans()
                if (plansResponse.isSuccessful && plansResponse.body() != null) {
                    plansList = plansResponse.body()!!.plans
                }
                val serversResponse = api.getMikroTikServers()
                if (serversResponse.isSuccessful && serversResponse.body() != null) {
                    serversList = serversResponse.body()!!.servers
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "👤 إدارة المشتركين",
                color = Color.White,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold
            )

            PremiumButton(
                onClick = { showAddDialog = true },
                modifier = Modifier.height(38.dp)
            ) {
                Icon(imageVector = Icons.Filled.Add, contentDescription = "إضافة", tint = Color.Black, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(text = "إضافة مشترك", color = Color.Black, fontWeight = FontWeight.Bold, fontSize = 12.sp)
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        PremiumTextField(
            value = searchQuery,
            onValueChange = {
                searchQuery = it
                fetchSubscribers(it)
            },
            label = "البحث",
            placeholder = "ابحث باسم المستخدم أو الهاتف...",
            trailingIcon = { Icon(imageVector = Icons.Filled.Search, contentDescription = "بحث", tint = Gold) },
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(16.dp))

        if (isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Gold)
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (subscribersList.isEmpty()) {
                    item {
                        Box(modifier = Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                            Text(text = "لا يوجد مشتركين مطابقين.", color = TextGray)
                        }
                    }
                } else {
                    items(subscribersList) { sub ->
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .premiumCard()
                                .clickable { selectedSubscriberDetails = sub }
                                .padding(16.dp)
                        ) {
                            Column {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column {
                                        Text(text = sub.fullname ?: sub.username, color = Color.White, fontWeight = FontWeight.Bold)
                                        Text(text = "اسم الحساب: ${sub.username}", color = TextGray, fontSize = 12.sp)
                                    }
                                    StatusBadge(status = sub.status ?: "active")
                                }

                                Divider(modifier = Modifier.padding(vertical = 10.dp), color = Color.White.copy(alpha = 0.05f))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(text = "الباقة: ${sub.plan_name ?: "غير محدد"}", color = Color.White, fontSize = 12.sp)
                                    Text(text = "انتهاء: ${sub.expiry_date ?: "غير محدد"}", color = TextGray, fontSize = 12.sp)
                                }

                                if (sub.total_bytes_in != null && sub.total_bytes_out != null) {
                                    Spacer(modifier = Modifier.height(8.dp))
                                    val totalBytes = (sub.total_bytes_in ?: 0L) + (sub.total_bytes_out ?: 0L)
                                    Text(
                                        text = "الاستهلاك الإجمالي: ${formatBytes(totalBytes)} (تحميل: ${formatBytes(sub.total_bytes_in)} / رفع: ${formatBytes(sub.total_bytes_out)})",
                                        color = Gold,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        AddSubscriberDialog(
            plans = plansList,
            servers = serversList,
            onDismiss = { showAddDialog = false },
            onSuccess = {
                showAddDialog = false
                fetchSubscribers("")
            }
        )
    }

    selectedSubscriberDetails?.let { sub ->
        SubscriberDetailsDialog(
            subscriber = sub,
            onDismiss = { selectedSubscriberDetails = null },
            onEditClick = {
                selectedSubscriberDetails = null
                subscriberToEdit = sub
            }
        )
    }

    subscriberToEdit?.let { sub ->
        EditSubscriberDialog(
            subscriber = sub,
            plans = plansList,
            servers = serversList,
            onDismiss = { subscriberToEdit = null },
            onSuccess = {
                subscriberToEdit = null
                fetchSubscribers("")
            }
        )
    }
}

// ---------------------------------------------------------
// Tab 2: Admin MikroTik Control (Active User Sessions & Backups)
// ---------------------------------------------------------
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminMikroTikTab() {
    var serversList by remember { mutableStateOf<List<MikroTikServer>>(emptyList()) }
    var onlineUsersList by remember { mutableStateOf<List<OnlineUser>>(emptyList()) }
    var selectedServerId by remember { mutableStateOf<Int?>(null) }
    var isLoading by remember { mutableStateOf(false) }
    var isBackingUp by remember { mutableStateOf(false) }
    var serverResources by remember { mutableStateOf<ServerResourcesResponse?>(null) }
    var isLoadingResources by remember { mutableStateOf(false) }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val loadOnlineUsers = {
        isLoading = true
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.getOnlineUsers()
                if (response.isSuccessful && response.body() != null) {
                    val allUsers = response.body()!!.online_users
                    onlineUsersList = if (selectedServerId != null) {
                        allUsers.filter { it.server_id == selectedServerId }
                    } else {
                        allUsers
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(selectedServerId) {
        if (selectedServerId == null) {
            serverResources = null
            return@LaunchedEffect
        }
        loadOnlineUsers()
        isLoadingResources = true
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.getServerResources(selectedServerId!!)
                if (response.isSuccessful && response.body() != null) {
                    serverResources = response.body()
                } else {
                    serverResources = null
                }
            } catch (e: Exception) {
                e.printStackTrace()
                serverResources = null
            } finally {
                isLoadingResources = false
            }
        }
    }

    LaunchedEffect(Unit) {
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.getMikroTikServers()
                if (response.isSuccessful && response.body() != null) {
                    serversList = response.body()!!.servers
                    if (serversList.isNotEmpty()) {
                        selectedServerId = serversList[0].id
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "⚡ التحكم بالمايكروتك والشبكة الحية",
            color = Color.White,
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold
        )

        Spacer(modifier = Modifier.height(12.dp))

        if (serversList.isNotEmpty()) {
            Text(text = "اختر السيرفر للتحكم واستعراض الموارد:", color = TextGray, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            Spacer(modifier = Modifier.height(6.dp))
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp)
            ) {
                items(serversList) { server ->
                    val isSelected = selectedServerId == server.id
                    Box(
                        modifier = Modifier
                            .background(
                                if (isSelected) Gold.copy(alpha = 0.15f) else Color.White.copy(alpha = 0.05f),
                                shape = RoundedCornerShape(10.dp)
                            )
                            .border(
                                width = 1.dp,
                                color = if (isSelected) Gold else Color.White.copy(alpha = 0.1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                            .clickable { selectedServerId = server.id }
                            .padding(horizontal = 14.dp, vertical = 8.dp)
                    ) {
                        Column {
                            Text(
                                text = server.name,
                                color = if (isSelected) Gold else Color.White,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = server.host,
                                color = TextGray,
                                fontSize = 10.sp
                            )
                        }
                    }
                }
            }
        }

        if (isLoadingResources) {
            Box(modifier = Modifier.fillMaxWidth().height(80.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Gold, modifier = Modifier.size(24.dp))
            }
            Spacer(modifier = Modifier.height(12.dp))
        } else if (serverResources != null) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(16.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(text = "📊 حالة السيرفر والتحمل", color = Gold, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        Text(text = "متصل ✔", color = Color(0xFF10B981), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                    Divider(color = Color.White.copy(alpha = 0.05f))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceAround
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(text = "المعالج CPU", color = TextGray, fontSize = 11.sp)
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(text = "${serverResources!!.cpu}%", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(text = "الذاكرة RAM", color = TextGray, fontSize = 11.sp)
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(text = "${serverResources!!.memory}%", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(text = "التشغيل Uptime", color = TextGray, fontSize = 11.sp)
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(text = serverResources!!.uptime, color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
            Spacer(modifier = Modifier.height(12.dp))
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(text = "سجل المتصلين بالمايكروتك حالياً", color = TextGray, fontSize = 12.sp)

            PremiumButton(
                onClick = {
                    if (selectedServerId != null) {
                        isBackingUp = true
                        scope.launch {
                            try {
                                val api = NetworkClient.getApiService(context)
                                val response = api.triggerMikroTikBackup(mapOf("server_id" to selectedServerId!!))
                                if (response.isSuccessful) {
                                    // Backup successful
                                }
                            } catch (e: Exception) {
                                e.printStackTrace()
                            } finally {
                                isBackingUp = false
                            }
                        }
                    }
                },
                enabled = selectedServerId != null && !isBackingUp,
                modifier = Modifier.height(38.dp)
            ) {
                if (isBackingUp) {
                    CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                } else {
                    Icon(imageVector = Icons.Filled.Backup, contentDescription = "نسخ احتياطي", tint = Color.Black, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(text = "أخذ نسخة احتياطية", color = Color.Black, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Gold)
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (onlineUsersList.isEmpty()) {
                    item {
                        Box(modifier = Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                            Text(text = "لا يوجد مشتركين متصلين حالياً بالشبكة.", color = TextGray)
                        }
                    }
                } else {
                    items(onlineUsersList) { onlineUser ->
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .premiumGlowCard(Color(0xFF10B981).copy(alpha = 0.05f))
                                .padding(16.dp)
                        ) {
                            Column {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Box(
                                            modifier = Modifier
                                                .size(8.dp)
                                                .background(Color(0xFF10B981), RoundedCornerShape(4.dp))
                                        )
                                        Spacer(modifier = Modifier.width(8.dp))
                                        Text(text = onlineUser.name, color = Color.White, fontWeight = FontWeight.Bold)
                                    }
                                    
                                    Button(
                                        onClick = {
                                            scope.launch {
                                                try {
                                                    val api = NetworkClient.getApiService(context)
                                                    api.disconnectActiveUser(
                                                        DisconnectPayload(
                                                            server_id = onlineUser.server_id ?: selectedServerId ?: 1,
                                                            username = onlineUser.name,
                                                            connection_type = onlineUser.connection_type ?: "pppoe"
                                                        )
                                                    )
                                                    loadOnlineUsers()
                                                } catch (e: Exception) {
                                                    e.printStackTrace()
                                                }
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444)),
                                        shape = RoundedCornerShape(8.dp),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                        modifier = Modifier.height(30.dp)
                                    ) {
                                        Text(text = "طرد / فصل الجلسة", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    }
                                }

                                Divider(modifier = Modifier.padding(vertical = 10.dp), color = Color.White.copy(alpha = 0.05f))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(text = "عنوان IP: ${onlineUser.address}", color = TextGray, fontSize = 11.sp)
                                    Text(text = "مدة الاتصال: ${onlineUser.uptime}", color = TextGray, fontSize = 11.sp)
                                }

                                Spacer(modifier = Modifier.height(4.dp))

                                val totalBytes = onlineUser.bytes_in + onlineUser.bytes_out
                                Text(
                                    text = "الاستهلاك الفعلي: ${formatBytes(totalBytes)} (تنزيل: ${formatBytes(onlineUser.bytes_in)} / رفع: ${formatBytes(onlineUser.bytes_out)})",
                                    color = Gold,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------
// Tab 3: Announcements & Notifications
// ---------------------------------------------------------
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminSupportTab() {
    var announcementTitle by remember { mutableStateOf("") }
    var announcementMessage by remember { mutableStateOf("") }
    var isSending by remember { mutableStateOf(false) }
    var statusMessage by remember { mutableStateOf<String?>(null) }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "📢 بث إعلان شريطي متحرك في التطبيق",
            color = Color.White,
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold
        )

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .premiumCard()
                .padding(20.dp)
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(text = "قم بنشر تعميم فوري للمشتركين والوكلاء يظهر في أعلى شاشاتهم فوراً.", color = TextGray, fontSize = 12.sp)

                PremiumTextField(
                    value = announcementTitle,
                    onValueChange = { announcementTitle = it },
                    label = "عنوان التعميم",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = announcementMessage,
                    onValueChange = { announcementMessage = it },
                    label = "تفاصيل الإعلان",
                    singleLine = false,
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )

                statusMessage?.let {
                    Text(text = it, color = Gold, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }

                PremiumButton(
                    onClick = {
                        if (announcementTitle.isBlank() || announcementMessage.isBlank()) {
                            statusMessage = "الرجاء إدخال العنوان والمحتوى"
                            return@PremiumButton
                        }
                        isSending = true
                        statusMessage = null
                        scope.launch {
                            try {
                                val api = NetworkClient.getApiService(context)
                                val response = api.sendMessage(SendMessagePayload(0, "$announcementTitle: $announcementMessage"))
                                if (response.isSuccessful) {
                                    statusMessage = "✔ تم إرسال وبث التعميم بنجاح لجميع الأجهزة!"
                                    announcementTitle = ""
                                    announcementMessage = ""
                                } else {
                                    statusMessage = "❌ فشل إرسال التعميم"
                                }
                            } catch (e: Exception) {
                                statusMessage = "❌ فشل الاتصال بالشبكة"
                                e.printStackTrace()
                            } finally {
                                isSending = false
                            }
                        }
                    },
                    enabled = !isSending,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                ) {
                    if (isSending) {
                        CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(20.dp))
                    } else {
                        Text(text = "إرسال وبث الإعلان الآن", color = Color.Black, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------
// Dialog: Add Subscriber
// ---------------------------------------------------------
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddSubscriberDialog(
    plans: List<Plan>,
    servers: List<MikroTikServer>,
    onDismiss: () -> Unit,
    onSuccess: () -> Unit
) {
    var username by remember { mutableStateOf("") }
    var fullname by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var nationalId by remember { mutableStateOf("") }
    
    var selectedPlanId by remember { mutableStateOf(plans.firstOrNull()?.id ?: 0) }
    var selectedServerId by remember { mutableStateOf(servers.firstOrNull()?.id ?: 0) }
    var connectionType by remember { mutableStateOf("pppoe") }
    var isRunNet by remember { mutableStateOf(0) }
    
    var isSubmitting by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(text = "➕ إضافة مشترك جديد للشبكة", color = Gold, fontSize = 16.sp, fontWeight = FontWeight.Bold)
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                PremiumTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = "اسم المستخدم (Username)",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = fullname,
                    onValueChange = { fullname = it },
                    label = "الاسم الكامل للمشترك",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = "رقم الهاتف",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = nationalId,
                    onValueChange = { nationalId = it },
                    label = "الرقم الوطني للهوية",
                    modifier = Modifier.fillMaxWidth()
                )

                Text(text = "نوع الاتصال", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = connectionType == "pppoe", onClick = { connectionType = "pppoe" })
                        Text(text = "PPPoE")
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = connectionType == "hotspot", onClick = { connectionType = "hotspot" })
                        Text(text = "Hotspot")
                    }
                }

                if (plans.isNotEmpty()) {
                    Text(text = "اختر الباقة", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                    plans.forEach { plan ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            RadioButton(selected = selectedPlanId == plan.id, onClick = { selectedPlanId = plan.id })
                            Text(text = "${plan.name} (${plan.price.toInt()} ل.س)")
                        }
                    }
                }

                if (servers.isNotEmpty()) {
                    Text(text = "سيرفر المايكروتك", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                    servers.forEach { srv ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            RadioButton(selected = selectedServerId == srv.id, onClick = { selectedServerId = srv.id })
                            Text(text = srv.name)
                        }
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = isRunNet == 1, onCheckedChange = { isRunNet = if (it) 1 else 0 })
                    Text(text = "تفعيل ميزة رن نت (RUNNET)")
                }

                errorMsg?.let {
                    Text(text = it, color = MaterialTheme.colorScheme.error, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (username.isBlank() || fullname.isBlank() || phone.isBlank() || nationalId.isBlank()) {
                        errorMsg = "جميع الحقول مطلوبة"
                        return@Button
                    }
                    isSubmitting = true
                    errorMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val response = api.createSubscriber(
                                CreateSubscriberPayload(
                                    username = username.trim(),
                                    fullname = fullname.trim(),
                                    phone = phone.trim(),
                                    national_id = nationalId.trim(),
                                    birth_date = null,
                                    plan_id = selectedPlanId,
                                    connection_type = connectionType,
                                    mikrotik_server_id = selectedServerId,
                                    is_run_net = isRunNet
                                )
                            )
                            if (response.isSuccessful) {
                                onSuccess()
                            } else {
                                errorMsg = response.errorBody()?.string() ?: "حدث خطأ أثناء الإضافة"
                            }
                        } catch (e: Exception) {
                            errorMsg = "خطأ في الاتصال بالخادم"
                            e.printStackTrace()
                        } finally {
                            isSubmitting = false
                        }
                    }
                },
                enabled = !isSubmitting,
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
            ) {
                if (isSubmitting) {
                    CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                } else {
                    Text(text = "حفظ وإضافة", color = Color.Black, fontWeight = FontWeight.Bold)
                }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(text = "إلغاء", color = Color.Gray)
            }
        }
    )
}

@Composable
fun StatusBadge(status: String) {
    val bgColor = if (status == "active") Color(0xFF10B981).copy(alpha = 0.15f) else Color(0xFFEF4444).copy(alpha = 0.15f)
    val txtColor = if (status == "active") Color(0xFF10B981) else Color(0xFFEF4444)
    val text = if (status == "active") "نشط" else "منتهي"

    Box(
        modifier = Modifier
            .background(bgColor, RoundedCornerShape(6.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp)
    ) {
        Text(text = text, color = txtColor, fontSize = 11.sp, fontWeight = FontWeight.Bold)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SubscriberDetailsDialog(
    subscriber: Subscriber,
    onDismiss: () -> Unit,
    onEditClick: () -> Unit
) {
    val context = LocalContext.current
    val cleanPhone = (subscriber.phone ?: "").replace("+", "").replace(" ", "").replace("-", "")

    val openWhatsApp = { textTemplate: String ->
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/$cleanPhone?text=${Uri.encode(textTemplate)}"))
            context.startActivity(intent)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(text = "📋 تفاصيل المشترك", color = Gold, fontSize = 16.sp, fontWeight = FontWeight.Bold)
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                AdminDetailRow(label = "الاسم الكامل", value = subscriber.fullname ?: "—")
                AdminDetailRow(label = "اسم المستخدم", value = subscriber.username)
                AdminDetailRow(label = "كلمة المرور", value = subscriber.password ?: "—")
                AdminDetailRow(label = "الهاتف", value = subscriber.phone ?: "—")
                AdminDetailRow(label = "الرقم الوطني", value = subscriber.national_id ?: "—")
                AdminDetailRow(label = "الباقة", value = subscriber.plan_name ?: "—")
                AdminDetailRow(label = "السعر", value = "${(subscriber.price ?: 0f).toInt().toLocaleString()} ل.س")
                AdminDetailRow(label = "تاريخ الانتهاء", value = subscriber.expiry_date ?: "—")
                AdminDetailRow(label = "الديون المستحقة", value = "${(subscriber.remaining_debt ?: 0f).toInt().toLocaleString()} ل.س")
                AdminDetailRow(label = "الحالة", value = if (subscriber.status == "active") "نشط" else "منتهي")
                AdminDetailRow(label = "رن نت", value = if (subscriber.is_run_net == 1) "نعم" else "لا")

                Spacer(modifier = Modifier.height(10.dp))
                Divider(color = Color.White.copy(alpha = 0.05f))
                Text(text = "💬 إرسال عبر الواتساب:", color = Gold, fontSize = 12.sp, fontWeight = FontWeight.Bold)

                Button(
                    onClick = {
                        val text = "📡 شبكة غزلان نت 📡\nمرحباً ${subscriber.fullname ?: ""}\n👤 اسم المستخدم: ${subscriber.username}\n🔑 كلمة المرور: ${subscriber.password ?: ""}\n📅 تاريخ الانتهاء: ${subscriber.expiry_date ?: ""}\n📶 الباقة: ${subscriber.plan_name ?: ""}"
                        openWhatsApp(text)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF25D366)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(text = "إرسال الإعدادات 📱", color = Color.White, fontWeight = FontWeight.Bold)
                }

                Button(
                    onClick = {
                        val text = "📡 تنبيه غزلان نت 📡\nأهلاً ${subscriber.fullname ?: ""}\nنذكرك بأن اشتراكك ينتهي في ${subscriber.expiry_date ?: ""}.\nيرجى التجديد قبل انتهاء الاشتراك ⏰"
                        openWhatsApp(text)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEAB308)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(text = "تذكير بالانتهاء 🔔", color = Color.Black, fontWeight = FontWeight.Bold)
                }

                Button(
                    onClick = {
                        val text = "📡 شبكة غزلان نت 📡\nمرحباً ${subscriber.fullname ?: ""}\nتم استلام دفعتك وتجديد الاشتراك بنجاح!\n💰 المبلغ: ${(subscriber.price ?: 0f).toInt()} ل.س\n📅 تاريخ الانتهاء الجديد: ${subscriber.expiry_date ?: ""}\nشكراً لتعاملك معنا وتمنياتنا لك بإنترنت ممتع! 🌐"
                        openWhatsApp(text)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF10B981)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(text = "تأكيد الدفع والتجديد ✔", color = Color.Black, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = onEditClick,
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
            ) {
                Text(text = "تعديل البيانات ✏", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(text = "إلغاء", color = Color.Gray)
            }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EditSubscriberDialog(
    subscriber: Subscriber,
    plans: List<Plan>,
    servers: List<MikroTikServer>,
    onDismiss: () -> Unit,
    onSuccess: () -> Unit
) {
    var fullname by remember { mutableStateOf(subscriber.fullname ?: "") }
    var phone by remember { mutableStateOf(subscriber.phone ?: "") }
    var nationalId by remember { mutableStateOf(subscriber.national_id ?: "") }
    var password by remember { mutableStateOf(subscriber.password ?: "") }
    
    var selectedPlanId by remember { mutableStateOf(subscriber.plan_id ?: (plans.firstOrNull()?.id ?: 0)) }
    var selectedServerId by remember { mutableStateOf(subscriber.mikrotik_server_id ?: (servers.firstOrNull()?.id ?: 0)) }
    var connectionType by remember { mutableStateOf(subscriber.connection_type ?: "pppoe") }
    var status by remember { mutableStateOf(subscriber.status ?: "active") }
    var isRunNet by remember { mutableStateOf(subscriber.is_run_net ?: 0) }
    var notes by remember { mutableStateOf(subscriber.notes ?: "") }
    var expiryDate by remember { mutableStateOf(subscriber.expiry_date ?: "") }
    
    var isSubmitting by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(text = "✏ تعديل بيانات المشترك", color = Gold, fontSize = 16.sp, fontWeight = FontWeight.Bold)
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                PremiumTextField(
                    value = subscriber.username,
                    onValueChange = {},
                    label = "اسم المستخدم (لا يمكن تعديله)",
                    enabled = false,
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = fullname,
                    onValueChange = { fullname = it },
                    label = "الاسم الكامل للمشترك",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = "كلمة المرور",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = "رقم الهاتف",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = nationalId,
                    onValueChange = { nationalId = it },
                    label = "الرقم الوطني للهوية",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = expiryDate,
                    onValueChange = { expiryDate = it },
                    label = "تاريخ الانتهاء (YYYY-MM-DD)",
                    modifier = Modifier.fillMaxWidth()
                )

                PremiumTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = "ملاحظات",
                    singleLine = false,
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )

                Text(text = "حالة الاشتراك", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = status == "active", onClick = { status = "active" })
                        Text(text = "نشط")
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = status == "expired", onClick = { status = "expired" })
                        Text(text = "منتهي")
                    }
                }

                Text(text = "نوع الاتصال", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = connectionType == "pppoe", onClick = { connectionType = "pppoe" })
                        Text(text = "PPPoE")
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = connectionType == "hotspot", onClick = { connectionType = "hotspot" })
                        Text(text = "Hotspot")
                    }
                }

                if (plans.isNotEmpty()) {
                    Text(text = "اختر الباقة", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                    plans.forEach { plan ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            RadioButton(selected = selectedPlanId == plan.id, onClick = { selectedPlanId = plan.id })
                            Text(text = "${plan.name} (${plan.price.toInt()} ل.س)")
                        }
                    }
                }

                if (servers.isNotEmpty()) {
                    Text(text = "سيرفر المايكروتك", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextGray)
                    servers.forEach { srv ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            RadioButton(selected = selectedServerId == srv.id, onClick = { selectedServerId = srv.id })
                            Text(text = srv.name)
                        }
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = isRunNet == 1, onCheckedChange = { isRunNet = if (it) 1 else 0 })
                    Text(text = "تفعيل ميزة رن نت (RUNNET)")
                }

                errorMsg?.let {
                    Text(text = it, color = MaterialTheme.colorScheme.error, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (fullname.isBlank() || phone.isBlank() || nationalId.isBlank() || password.isBlank() || expiryDate.isBlank()) {
                        errorMsg = "جميع الحقول مطلوبة"
                        return@Button
                    }
                    isSubmitting = true
                    errorMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val response = api.updateSubscriber(
                                UpdateSubscriberPayload(
                                    id = subscriber.id,
                                    fullname = fullname.trim(),
                                    phone = phone.trim(),
                                    national_id = nationalId.trim(),
                                    expiry_date = expiryDate.trim(),
                                    plan_id = selectedPlanId,
                                    connection_type = connectionType,
                                    status = status,
                                    password = password.trim(),
                                    notes = notes.trim(),
                                    is_run_net = isRunNet
                                )
                            )
                            if (response.isSuccessful) {
                                onSuccess()
                            } else {
                                errorMsg = response.errorBody()?.string() ?: "حدث خطأ أثناء التعديل"
                            }
                        } catch (e: Exception) {
                            errorMsg = "خطأ في الاتصال بالخادم"
                            e.printStackTrace()
                        } finally {
                            isSubmitting = false
                        }
                    }
                },
                enabled = !isSubmitting,
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
            ) {
                if (isSubmitting) {
                    CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                } else {
                    Text(text = "حفظ التعديلات", color = Color.Black, fontWeight = FontWeight.Bold)
                }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(text = "إلغاء", color = Color.Gray)
            }
        }
    )
}

@Composable
fun AdminDetailRow(label: String, value: String, valueColor: Color = Color.White) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(text = label, color = TextGray, fontSize = 13.sp)
        Text(text = value, color = valueColor, fontSize = 13.sp, fontWeight = FontWeight.Bold)
    }
}
