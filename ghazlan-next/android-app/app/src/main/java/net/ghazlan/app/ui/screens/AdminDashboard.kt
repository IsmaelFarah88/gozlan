package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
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
                        text = "غزلان نت - لوحة المدير",
                        color = Gold,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Black
                    )
                    Text(
                        text = "مرحباً، ${sessionManager.userFullName ?: "المدير"}",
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
                Text(text = "المالية", modifier = Modifier.padding(12.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }) {
                Text(text = "المشتركون", modifier = Modifier.padding(12.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }) {
                Text(text = "الشبكة والتحكم", modifier = Modifier.padding(12.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 3, onClick = { selectedTab = 3 }) {
                Text(text = "إعلانات ودعم", modifier = Modifier.padding(12.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }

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

            Button(
                onClick = { showAddDialog = true },
                colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .height(38.dp)
                    .premiumButton()
            ) {
                Icon(imageVector = Icons.Filled.Add, contentDescription = "إضافة", tint = Color.Black)
                Spacer(modifier = Modifier.width(4.dp))
                Text(text = "إضافة مشترك", color = Color.Black, fontWeight = FontWeight.Bold, fontSize = 12.sp)
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        OutlinedTextField(
            value = searchQuery,
            onValueChange = {
                searchQuery = it
                fetchSubscribers(it)
            },
            placeholder = { Text("ابحث باسم المستخدم أو الهاتف...") },
            singleLine = true,
            trailingIcon = { Icon(imageVector = Icons.Filled.Search, contentDescription = "بحث", tint = Gold) },
            colors = TextFieldDefaults.outlinedTextFieldColors(
                focusedBorderColor = Gold,
                unfocusedBorderColor = Color.Gray.copy(alpha = 0.4f)
            ),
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
                                    StatusBadge(status = sub.status)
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
        loadOnlineUsers()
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

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(text = "سجل المتصلين بالمايكروتك حالياً", color = TextGray, fontSize = 12.sp)

            Button(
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
                colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .height(38.dp)
                    .premiumButton()
            ) {
                if (isBackingUp) {
                    CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(18.dp))
                } else {
                    Icon(imageVector = Icons.Filled.Backup, contentDescription = "نسخ احتياطي", tint = Color.Black)
                    Spacer(modifier = Modifier.width(4.dp))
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

                OutlinedTextField(
                    value = announcementTitle,
                    onValueChange = { announcementTitle = it },
                    label = { Text("عنوان التعميم") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(
                        focusedBorderColor = Gold,
                        unfocusedBorderColor = Color.Gray.copy(alpha = 0.4f)
                    ),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = announcementMessage,
                    onValueChange = { announcementMessage = it },
                    label = { Text("تفاصيل الإعلان") },
                    minLines = 3,
                    colors = TextFieldDefaults.outlinedTextFieldColors(
                        focusedBorderColor = Gold,
                        unfocusedBorderColor = Color.Gray.copy(alpha = 0.4f)
                    ),
                    modifier = Modifier.fillMaxWidth()
                )

                statusMessage?.let {
                    Text(text = it, color = Gold, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }

                Button(
                    onClick = {
                        if (announcementTitle.isBlank() || announcementMessage.isBlank()) {
                            statusMessage = "الرجاء إدخال العنوان والمحتوى"
                            return@Button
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
                    colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                        .premiumButton()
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
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("اسم المستخدم (Username)") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = fullname,
                    onValueChange = { fullname = it },
                    label = { Text("الاسم الكامل للمشترك") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text("رقم الهاتف") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = nationalId,
                    onValueChange = { nationalId = it },
                    label = { Text("الرقم الوطني للهوية") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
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
