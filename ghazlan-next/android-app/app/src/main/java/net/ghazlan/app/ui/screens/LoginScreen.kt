package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import net.ghazlan.app.api.LoginRequest
import net.ghazlan.app.ui.theme.*
import net.ghazlan.app.utils.NetworkClient
import net.ghazlan.app.utils.SessionManager

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    sessionManager: SessionManager,
    onLoginSuccess: (role: String) -> Unit,
    onChangeIp: () -> Unit
) {
    var username by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    Box(
        modifier = Modifier
            .fillMaxSize()
            .liquidGlassBackground()
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .wrapContentHeight(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Logo / Branding Card with glow
            Card(
                modifier = Modifier
                    .size(80.dp)
                    .premiumGlowCard(Gold.copy(alpha = 0.25f)),
                colors = CardDefaults.cardColors(containerColor = Color.Transparent)
            ) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text(text = "📡", fontSize = 36.sp)
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            // Header Title
            Text(
                text = "بوابة غزلان نت",
                color = Gold,
                fontSize = 28.sp,
                fontWeight = FontWeight.Black,
                modifier = Modifier.padding(bottom = 6.dp)
            )

            Text(
                text = "سجل الدخول للمتابعة وإدارة حسابك المالي والاشتراك.",
                color = TextGray,
                fontSize = 13.sp,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(bottom = 24.dp)
            )

            // Glassmorphism Form Card
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .premiumCard()
                    .padding(24.dp)
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    // Username Field
                    PremiumTextField(
                        value = username,
                        onValueChange = { username = it },
                        label = "اسم المستخدم",
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Text,
                            imeAction = ImeAction.Next
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    // Password Field
                    PremiumTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = "كلمة المرور",
                        singleLine = true,
                        visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Password,
                            imeAction = ImeAction.Done
                        ),
                        trailingIcon = {
                            IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                Icon(
                                    imageVector = if (passwordVisible) Icons.Filled.Visibility else Icons.Filled.VisibilityOff,
                                    contentDescription = "عرض كلمة المرور",
                                    tint = Color.Gray
                                )
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    )

                    errorMessage?.let {
                        Text(
                            text = it,
                            color = MaterialTheme.colorScheme.error,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(top = 12.dp),
                            textAlign = TextAlign.Center
                        )
                    }

                    Spacer(modifier = Modifier.height(24.dp))

                    // Login Button with gold gradient
                    Button(
                        onClick = {
                            if (username.isBlank() || password.isBlank()) {
                                errorMessage = "الرجاء إدخال اسم المستخدم وكلمة المرور"
                                return@Button
                            }
                            isLoading = true
                            errorMessage = null
                            scope.launch {
                                try {
                                    val api = NetworkClient.getApiService(context)
                                    val response = api.login(LoginRequest(username.trim(), password.trim()))
                                    
                                    if (response.isSuccessful && response.body() != null) {
                                        val body = response.body()!!
                                        val role = body.user.role
                                        
                                        if (role == "subscriber" || role == "agent" || role == "admin" || role == "employee") {
                                            sessionManager.username = body.user.username
                                            sessionManager.userFullName = body.user.full_name
                                            sessionManager.userRole = role
                                            sessionManager.walletBalance = body.user.wallet_balance
                                            
                                            // Fetch and register FCM token
                                            try {
                                                com.google.firebase.messaging.FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                                                    if (task.isSuccessful && task.result != null) {
                                                        val fToken = task.result
                                                        sessionManager.fcmToken = fToken
                                                        scope.launch(kotlinx.coroutines.Dispatchers.IO) {
                                                            try {
                                                                val fApi = NetworkClient.getApiService(context)
                                                                fApi.registerDeviceToken(mapOf("token" to fToken, "device_type" to "android"))
                                                            } catch (e: Exception) {
                                                                e.printStackTrace()
                                                            }
                                                        }
                                                    }
                                                }
                                            } catch (e: Exception) {
                                                e.printStackTrace()
                                            }
                                            
                                            isLoading = false
                                            onLoginSuccess(role)
                                        } else {
                                            isLoading = false
                                            errorMessage = "عذراً، هذا التطبيق مخصص للمدراء والوكلاء والمشتركين فقط."
                                            sessionManager.logout()
                                        }
                                    } else {
                                        isLoading = false
                                        val errBody = response.errorBody()?.string()
                                        errorMessage = if (errBody?.contains("error") == true && errBody.contains(":")) {
                                            errBody.substringAfter("error\":\"").substringBefore("\"")
                                        } else {
                                            "اسم المستخدم أو كلمة المرور غير صحيحة"
                                        }
                                    }
                                } catch (e: Exception) {
                                    isLoading = false
                                    errorMessage = "تعذر الاتصال بالخادم. يرجى التحقق من الشبكة."
                                    e.printStackTrace()
                                }
                            }
                        },
                        enabled = !isLoading,
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                            .premiumButton()
                    ) {
                        if (isLoading) {
                            CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(24.dp))
                        } else {
                            Text(
                                text = "تسجيل الدخول للشبكة",
                                color = Color.Black,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(24.dp))
        }
    }
}
