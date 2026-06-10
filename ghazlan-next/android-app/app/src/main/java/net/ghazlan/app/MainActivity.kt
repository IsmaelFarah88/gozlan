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
import net.ghazlan.app.ui.screens.AgentDashboard
import net.ghazlan.app.ui.screens.LoginScreen
import net.ghazlan.app.ui.screens.SetupScreen
import net.ghazlan.app.ui.screens.SubscriberDashboard
import net.ghazlan.app.ui.screens.AdminDashboard
import net.ghazlan.app.ui.theme.GhazlanNetTheme
import net.ghazlan.app.utils.SessionManager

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
        
        val sessionManager = SessionManager(this)

        setContent {
            GhazlanNetTheme {
                var currentScreen by remember { mutableStateOf(Screen.Splash) }

                LaunchedEffect(Unit) {
                    delay(2000) // Show splash for 2 seconds
                    currentScreen = when {
                        sessionManager.baseUrl == null -> Screen.Setup
                        !sessionManager.isLoggedIn() -> Screen.Login
                        sessionManager.userRole == "subscriber" -> Screen.SubscriberDashboard
                        sessionManager.userRole == "agent" -> Screen.AgentDashboard
                        sessionManager.userRole == "admin" -> Screen.AdminDashboard
                        else -> Screen.Login
                    }
                }

                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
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
                                    "admin" -> Screen.AdminDashboard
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
