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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.text.KeyboardOptions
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
                }
                
                // 2. Fetch payment requests
                val prResponse = api.getPaymentRequests()
                if (prResponse.isSuccessful && prResponse.body() != null) {
                    paymentRequests = prResponse.body()!!.requests
                }
            } catch (e: Exception) {
                errorMessage = "خطأ في الاتصال بالخادم"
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
                Text(text = "المحفظة", modifier = Modifier.padding(14.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }) {
                Text(text = "المشتركون", modifier = Modifier.padding(14.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }) {
                Text(text = "الدعم", modifier = Modifier.padding(14.dp), fontWeight = FontWeight.Bold, fontSize = 13.sp)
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
                    Text(
                        text = "${balance.toInt().toLocaleString()} ل.س",
                        color = Color(0xFF10B981),
                        fontSize = 28.sp,
                        fontWeight = FontWeight.Black
                    )
                    
                    Spacer(modifier = Modifier.height(20.dp))
                    
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Button(
                            onClick = onRenewClick,
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                                .premiumButton()
                        ) {
                            Text(text = "تجديد لمشترك 🔄", color = Color.Black, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        
                        Button(
                            onClick = onTopupClick,
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1F2937)),
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                                .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(12.dp))
                        ) {
                            Text(text = "طلب رصيد 💰", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    Button(
                        onClick = onTransferClick,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2D3748)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(46.dp)
                            .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(12.dp))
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
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        OutlinedTextField(
            value = queryStr,
            onValueChange = { queryStr = it },
            placeholder = { Text("بحث عن مشترك بالاسم أو يوزر الاشتراك...") },
            singleLine = true,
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
            colors = TextFieldDefaults.outlinedTextFieldColors(
                focusedBorderColor = Gold,
                unfocusedBorderColor = Color.Gray.copy(alpha = 0.4f),
                focusedLabelColor = Gold
            ),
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
                        }
                    }
                }
            }
        }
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
                
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("اسم المشترك أو الوصف") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )
                
                OutlinedTextField(
                    value = amount,
                    onValueChange = { amount = it },
                    label = { Text("المبلغ المطلوب (ل.س)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (name.isBlank() || amount.isBlank()) {
                        errMsg = "يرجى تعبئة الحقول كاملة"
                        return@Button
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
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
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
                
                OutlinedTextField(
                    value = subagentId,
                    onValueChange = { subagentId = it },
                    label = { Text("معرف الوكيل الفرعي (ID)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )
                
                OutlinedTextField(
                    value = amount,
                    onValueChange = { amount = it },
                    label = { Text("المبلغ المراد تحويله (ل.س)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val targetId = subagentId.toIntOrNull()
                    val valAmount = amount.toDoubleOrNull()
                    if (targetId == null || valAmount == null) {
                        errMsg = "يرجى إدخال قيم عددية صالحة"
                        return@Button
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
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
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
    var isSending by remember { mutableStateOf(false) }
    var errMsg by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تجديد باقة عميل", fontWeight = FontWeight.Bold, color = Gold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(text = "قم بتجديد باقة العميل وسيتم خصم سعر الباقة من رصيد محفظتك.", fontSize = 12.sp, color = TextGray)
                
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("اسم المستخدم (يوزر المشترك)") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(focusedBorderColor = Gold),
                    modifier = Modifier.fillMaxWidth()
                )
                
                errMsg?.let {
                    Text(text = it, color = Color(0xFFEF4444), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (username.isBlank()) {
                        errMsg = "الرجاء إدخال اسم المستخدم"
                        return@Button
                    }
                    isSending = true
                    errMsg = null
                    scope.launch {
                        try {
                            val api = NetworkClient.getApiService(context)
                            val res = api.createPaymentRequest(PaymentRequestPayload(username.trim(), 0.0))
                            if (res.isSuccessful) {
                                onSuccess()
                            } else {
                                errMsg = "فشل التجديد: يوزر غير موجود أو رصيد غير كافٍ"
                            }
                        } catch (e: Exception) {
                            errMsg = "خطأ في الاتصال بالخادم"
                        } finally {
                            isSending = false
                        }
                    }
                },
                enabled = !isSending,
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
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
