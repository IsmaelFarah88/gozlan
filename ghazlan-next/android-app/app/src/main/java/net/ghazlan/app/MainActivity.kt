package net.ghazlan.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import net.ghazlan.app.ui.screens.AgentDashboard
import net.ghazlan.app.ui.screens.LoginScreen
import net.ghazlan.app.ui.screens.SetupScreen
import net.ghazlan.app.ui.screens.SubscriberDashboard
import net.ghazlan.app.ui.screens.AdminDashboard
import net.ghazlan.app.ui.theme.*
import net.ghazlan.app.utils.SessionManager
import net.ghazlan.app.utils.NetworkClient
import net.ghazlan.app.api.AppConfig
import net.ghazlan.app.api.AppConfigResponse
import android.content.Intent
import android.net.Uri
import androidx.compose.material3.*
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign

enum class Screen {
    Splash,
    Setup,
    Login,
    SubscriberDashboard,
    AgentDashboard,
    AdminDashboard
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        // Request POST_NOTIFICATIONS permission for Android 13+
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 101)
        }

        // Start background notifications polling
        enqueueNotificationPolling()
        
        val sessionManager = SessionManager(this)
 
        setContent {
            GhazlanNetTheme {
                var currentScreen by remember { mutableStateOf(Screen.Splash) }
                var isMaintenance by remember { mutableStateOf(false) }
                var maintenanceMessage by remember { mutableStateOf("") }
                var isUpdateRequired by remember { mutableStateOf(false) }
                var isUpdateOptional by remember { mutableStateOf(false) }
                var updateUrl by remember { mutableStateOf("") }

                LaunchedEffect(Unit) {
                    // Fetch remote config
                    try {
                        val api = NetworkClient.getApiService(this@MainActivity)
                        val response = api.getAppConfig()
                        if (response.isSuccessful && response.body() != null) {
                            val config = response.body()!!.config
                            
                            // Save broadcast parameters
                            sessionManager.broadcastActive = config.broadcast_active ?: 0
                            sessionManager.broadcastTitle = config.broadcast_title
                            sessionManager.broadcastMessage = config.broadcast_message
                            sessionManager.broadcastTarget = config.broadcast_target
                            
                            // Check Maintenance Mode
                            if (config.app_maintenance_mode == 1) {
                                isMaintenance = true
                                maintenanceMessage = config.app_maintenance_message ?: "النظام تحت الصيانة حالياً. يرجى المحاولة لاحقاً."
                                return@LaunchedEffect
                            }
                            
                            // Check Update Mode
                            val pInfo = packageManager.getPackageInfo(packageName, 0)
                            val currentVer = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
                                pInfo.longVersionCode.toInt()
                            } else {
                                pInfo.versionCode
                            }
                            
                            if ((config.app_min_version ?: 1) > currentVer) {
                                updateUrl = config.app_update_url ?: ""
                                if (config.app_force_update == 1) {
                                    isUpdateRequired = true
                                    return@LaunchedEffect
                                } else {
                                    isUpdateOptional = true
                                }
                            }
                        }
                    } catch (e: Exception) {
                        e.printStackTrace()
                    }

                    delay(2000) // Show splash for 2 seconds
                    currentScreen = when {
                        sessionManager.baseUrl == null -> Screen.Setup
                        !sessionManager.isLoggedIn() -> Screen.Login
                        sessionManager.userRole == "subscriber" -> Screen.SubscriberDashboard
                        sessionManager.userRole == "agent" -> Screen.AgentDashboard
                        sessionManager.userRole == "admin" || sessionManager.userRole == "employee" -> Screen.AdminDashboard
                        else -> Screen.Login
                    }

                    // Register device token on startup if logged in
                    if (sessionManager.isLoggedIn()) {
                        try {
                            com.google.firebase.messaging.FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                                if (task.isSuccessful && task.result != null) {
                                    val fToken = task.result
                                    sessionManager.fcmToken = fToken
                                    val api = NetworkClient.getApiService(this@MainActivity)
                                    kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.IO).launch {
                                        try {
                                            api.registerDeviceToken(mapOf("token" to fToken, "device_type" to "android"))
                                        } catch (e: Exception) {
                                            e.printStackTrace()
                                        }
                                    }
                                }
                            }
                        } catch (e: Exception) {
                            e.printStackTrace()
                        }
                    }
                }
 
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    if (isMaintenance) {
                        MaintenanceScreen(message = maintenanceMessage)
                    } else if (isUpdateRequired) {
                        ForceUpdateScreen(updateUrl = updateUrl)
                    } else {
                        when (currentScreen) {
                            Screen.Splash -> SplashScreen()
                            Screen.Setup -> SetupScreen(
                                sessionManager = sessionManager,
                                onSetupComplete = {
                                    currentScreen = Screen.Login
                                }
                            )
                            Screen.Login -> LoginScreen(
                                sessionManager = sessionManager,
                                onLoginSuccess = { role ->
                                    currentScreen = when (role) {
                                        "subscriber" -> Screen.SubscriberDashboard
                                        "admin", "employee" -> Screen.AdminDashboard
                                        else -> Screen.AgentDashboard
                                    }
                                },
                                onChangeIp = {
                                    currentScreen = Screen.Setup
                                }
                            )
                            Screen.SubscriberDashboard -> SubscriberDashboard(
                                sessionManager = sessionManager,
                                onLogout = {
                                    currentScreen = Screen.Login
                                }
                            )
                            Screen.AgentDashboard -> AgentDashboard(
                                sessionManager = sessionManager,
                                onLogout = {
                                    currentScreen = Screen.Login
                                }
                            )
                            Screen.AdminDashboard -> AdminDashboard(
                                sessionManager = sessionManager,
                                onLogout = {
                                    currentScreen = Screen.Login
                                }
                            )
                        }
                    }
                }

                if (isUpdateOptional) {
                    OptionalUpdateDialog(
                        updateUrl = updateUrl,
                        onDismiss = { isUpdateOptional = false }
                    )
                }
            }
        }
    }

    private fun enqueueNotificationPolling() {
        try {
            val constraints = androidx.work.Constraints.Builder()
                .setRequiredNetworkType(androidx.work.NetworkType.CONNECTED)
                .build()

            // Run immediately once
            val oneTimeRequest = androidx.work.OneTimeWorkRequestBuilder<net.ghazlan.app.utils.NotificationWorker>()
                .setConstraints(constraints)
                .build()
            androidx.work.WorkManager.getInstance(this).enqueue(oneTimeRequest)

            // Run periodically every 15 minutes
            val periodicRequest = androidx.work.PeriodicWorkRequestBuilder<net.ghazlan.app.utils.NotificationWorker>(
                15, java.util.concurrent.TimeUnit.MINUTES
            )
                .setConstraints(constraints)
                .build()

            androidx.work.WorkManager.getInstance(this).enqueueUniquePeriodicWork(
                "GhazlanNotificationsPolling",
                androidx.work.ExistingPeriodicWorkPolicy.KEEP,
                periodicRequest
            )
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}

@Composable
fun SplashScreen() {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF030712)),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Gold brand name
            Text(
                text = "غزلان نت",
                color = Color(0xFFD4AF37),
                fontSize = 42.sp,
                fontWeight = FontWeight.Black,
                letterSpacing = 2.sp
            )
            
            Spacer(modifier = Modifier.height(8.dp))
            
            Text(
                text = "نظام إدارة خدمات المشتركين والوكلاء",
                color = Color.Gray,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun MaintenanceScreen(message: String) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .liquidGlassBackground(),
        contentAlignment = Alignment.Center
    ) {
        Card(
            modifier = Modifier
                .padding(24.dp)
                .fillMaxWidth()
                .premiumGlowCard(Gold.copy(alpha = 0.25f))
                .padding(24.dp)
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(text = "🛠️", fontSize = 56.sp)
                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = "أعمال صيانة مجدولة",
                    color = Gold,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Black
                )
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = message,
                    color = Color.White,
                    fontSize = 14.sp,
                    textAlign = TextAlign.Center,
                    lineHeight = 20.sp
                )
            }
        }
    }
}

@Composable
fun ForceUpdateScreen(updateUrl: String) {
    val context = LocalContext.current
    Box(
        modifier = Modifier
            .fillMaxSize()
            .liquidGlassBackground(),
        contentAlignment = Alignment.Center
    ) {
        Card(
            modifier = Modifier
                .padding(24.dp)
                .fillMaxWidth()
                .premiumGlowCard(Color(0xFF38BDF8).copy(alpha = 0.25f))
                .padding(24.dp)
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(text = "🚀", fontSize = 56.sp)
                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = "تحديث إجباري جديد",
                    color = Color(0xFF38BDF8),
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Black
                )
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = "يتوفر إصدار جديد وهام جداً من التطبيق. يرجى تحميل التحديث لمتابعة استخدام الخدمة.",
                    color = Color.White,
                    fontSize = 14.sp,
                    textAlign = TextAlign.Center,
                    lineHeight = 20.sp
                )
                Spacer(modifier = Modifier.height(24.dp))
                PremiumButton(
                    onClick = {
                        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(updateUrl))
                        context.startActivity(intent)
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                ) {
                    Text(
                        text = "تحميل التحديث الآن 📥",
                        color = Color.Black,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OptionalUpdateDialog(updateUrl: String, onDismiss: () -> Unit) {
    val context = LocalContext.current
    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("🚀 ", fontSize = 22.sp)
                Text(
                    text = "تحديث جديد متوفر",
                    color = Gold,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp
                )
            }
        },
        text = {
            Text(
                text = "يتوفر إصدار أحدث من التطبيق يحتوي على تحسينات وميزات جديدة. هل ترغب في التحميل الآن؟",
                color = Color.White,
                fontSize = 13.sp,
                lineHeight = 18.sp
            )
        },
        confirmButton = {
            Button(
                onClick = {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(updateUrl))
                    context.startActivity(intent)
                    onDismiss()
                },
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
            ) {
                Text("تحميل", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("لاحقاً", color = Color.Gray)
            }
        },
        shape = RoundedCornerShape(20.dp),
        containerColor = Color(0xFF111827)
    )
}
