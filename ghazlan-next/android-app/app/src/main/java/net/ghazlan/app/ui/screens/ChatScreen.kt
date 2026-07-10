package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.ui.text.style.TextAlign
import coil.compose.AsyncImage
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Image
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.io.FileOutputStream
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import net.ghazlan.app.api.Message
import net.ghazlan.app.api.SendMessagePayload
import net.ghazlan.app.utils.NetworkClient
import net.ghazlan.app.utils.SessionManager
import net.ghazlan.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatScreen(
    sessionManager: SessionManager
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var conversationId by remember { mutableStateOf<Int?>(null) }
    var messages by remember { mutableStateOf<List<Message>>(emptyList()) }
    var inputMessage by remember { mutableStateOf("") }
    var isSending by remember { mutableStateOf(false) }
    var isLoading by remember { mutableStateOf(true) }
    val listState = rememberLazyListState()

    // Image upload states
    var selectedImageUri by remember { mutableStateOf<Uri?>(null) }
    var uploadedImageUrl by remember { mutableStateOf<String?>(null) }
    var isUploadingImage by remember { mutableStateOf(false) }

    // Fetch or find conversation
    LaunchedEffect(Unit) {
        scope.launch {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.getConversations()
                if (response.isSuccessful && response.body() != null) {
                    val list = response.body()!!.conversations
                    if (list.isNotEmpty()) {
                        conversationId = list[0].id
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                isLoading = false
            }
        }
    }

    // Polling messages every 3 seconds when conversationId is resolved
    LaunchedEffect(conversationId) {
        if (conversationId == null) return@LaunchedEffect
        while (true) {
            try {
                val api = NetworkClient.getApiService(context)
                val response = api.getMessages(conversationId!!)
                if (response.isSuccessful && response.body() != null) {
                    val newMessages = response.body()!!.messages.sortedBy { it.created_at }
                    if (newMessages.size != messages.size) {
                        messages = newMessages
                        // Scroll to bottom on new messages
                        if (messages.isNotEmpty()) {
                            listState.animateScrollToItem(messages.size - 1)
                        }
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
            delay(3000) // Poll every 3 seconds
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .imePadding() // Adjust for keyboard overlay
            .background(MaterialTheme.colorScheme.background)
    ) {
        var showDeleteDialog by remember { mutableStateOf(false) }

        if (showDeleteDialog) {
            AlertDialog(
                onDismissRequest = { showDeleteDialog = false },
                title = { Text("حذف المحادثة", color = Gold, fontWeight = FontWeight.Bold) },
                text = { Text("هل أنت متأكد من حذف هذه المحادثة بالكامل؟ سيتم مسح جميع الرسائل من الطرفين نهائياً.") },
                confirmButton = {
                    TextButton(onClick = {
                        showDeleteDialog = false
                        if (conversationId != null) {
                            isLoading = true
                            scope.launch {
                                try {
                                    val api = NetworkClient.getApiService(context)
                                    val res = api.deleteConversation(conversationId!!)
                                    if (res.isSuccessful && res.body()?.success == true) {
                                        conversationId = null
                                        messages = emptyList()
                                        val listRes = api.getConversations()
                                        if (listRes.isSuccessful && listRes.body() != null) {
                                            val list = listRes.body()!!.conversations
                                            if (list.isNotEmpty()) {
                                                conversationId = list[0].id
                                            }
                                        }
                                    }
                                } catch (e: Exception) {
                                    e.printStackTrace()
                                } finally {
                                    isLoading = false
                                }
                            }
                        }
                    }) {
                        Text("حذف من الطرفين", color = Color.Red, fontWeight = FontWeight.Bold)
                    }
                },
                dismissButton = {
                    TextButton(onClick = { showDeleteDialog = false }) {
                        Text("إلغاء", color = Color.Gray)
                    }
                }
            )
        }

        // Chat Header
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(0.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "الدعم الفني",
                        color = MaterialTheme.colorScheme.primary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "تواصل مباشرة مع موظفي الخدمة للمساعدة",
                        color = Color.Gray,
                        fontSize = 10.sp
                    )
                }

                if (conversationId != null) {
                    IconButton(onClick = { showDeleteDialog = true }) {
                        Icon(
                            imageVector = Icons.Filled.Delete,
                            contentDescription = "حذف المحادثة من الطرفين",
                            tint = Color.Red.copy(alpha = 0.8f)
                        )
                    }
                }
            }
        }

        if (isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
            }
        } else {
            // Messages list
            val baseUrl = sessionManager.baseUrl ?: "https://ghzlan.net"
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (messages.isEmpty()) {
                    item {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(40.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(text = "💬", fontSize = 48.sp)
                                Spacer(modifier = Modifier.height(12.dp))
                                Text(
                                    text = "لا توجد رسائل سابقة. أرسل استفسارك للدعم الفني وسنجيبك في أسرع وقت.",
                                    color = Color.Gray,
                                    fontSize = 12.sp,
                                    textAlign = TextAlign.Center
                                )
                            }
                        }
                    }
                } else {
                    items(messages) { msg ->
                        // Support user is usually user 1 (admin). So if sender is not 1, it is me.
                        val isMe = msg.sender_id != 1
                        
                        ChatBubble(message = msg, isMe = isMe, baseUrl = baseUrl)
                    }
                }
            }
        }

        // Image Picker Launcher
        val imageLauncher = rememberLauncherForActivityResult(
            contract = ActivityResultContracts.GetContent()
        ) { uri: Uri? ->
            if (uri != null) {
                selectedImageUri = uri
                isUploadingImage = true
                scope.launch {
                    try {
                        val part = getMultipartPartFromUri(context, uri)
                        if (part != null) {
                            val api = NetworkClient.getApiService(context)
                            val typeBody = "chat".toRequestBody("text/plain".toMediaTypeOrNull())
                            val response = api.uploadFile(typeBody, part)
                            if (response.isSuccessful && response.body()?.success == true) {
                                uploadedImageUrl = response.body()?.url
                            } else {
                                selectedImageUri = null
                            }
                        } else {
                            selectedImageUri = null
                        }
                    } catch (e: Exception) {
                        e.printStackTrace()
                        selectedImageUri = null
                    } finally {
                        isUploadingImage = false
                    }
                }
            }
        }

        // Send Input Area
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Selected Image Preview Thumbnail
                if (selectedImageUri != null) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(50.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .border(1.dp, Gold, RoundedCornerShape(8.dp))
                        ) {
                            AsyncImage(
                                model = selectedImageUri,
                                contentDescription = "Selected image preview",
                                modifier = Modifier.fillMaxSize(),
                                contentScale = androidx.compose.ui.layout.ContentScale.Crop
                            )
                            if (isUploadingImage) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .background(Color.Black.copy(alpha = 0.5f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    CircularProgressIndicator(
                                        color = Gold,
                                        modifier = Modifier.size(18.dp),
                                        strokeWidth = 2.dp
                                    )
                                }
                            }
                        }
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = if (isUploadingImage) "جاري رفع الصورة..." else "تم تجهيز الصورة للإرسال",
                            color = if (isUploadingImage) Color.Gray else Gold,
                            fontSize = 12.sp,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(onClick = {
                            selectedImageUri = null
                            uploadedImageUrl = null
                        }) {
                            Icon(
                                imageVector = Icons.Filled.Close,
                                contentDescription = "إزالة الصورة",
                                tint = Color.Red
                            )
                        }
                    }
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .navigationBarsPadding()
                        .padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(
                        onClick = { imageLauncher.launch("image/*") },
                        enabled = !isSending && !isUploadingImage && conversationId != null,
                        colors = IconButtonDefaults.iconButtonColors(contentColor = Gold),
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(imageVector = Icons.Filled.Image, contentDescription = "إرفاق صورة")
                    }

                    Spacer(modifier = Modifier.width(4.dp))

                    PremiumTextField(
                        value = inputMessage,
                        onValueChange = { inputMessage = it },
                        placeholder = "اكتب رسالتك هنا...",
                        label = "",
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Text,
                            imeAction = ImeAction.Send
                        ),
                        keyboardActions = KeyboardActions(
                            onSend = {
                                if ((inputMessage.isNotBlank() || uploadedImageUrl != null) && conversationId != null && !isUploadingImage) {
                                    val msgToSend = inputMessage.trim()
                                    val fileUrlToSend = uploadedImageUrl
                                    inputMessage = ""
                                    selectedImageUri = null
                                    uploadedImageUrl = null
                                    isSending = true
                                    scope.launch {
                                        try {
                                            val api = NetworkClient.getApiService(context)
                                            api.sendMessage(SendMessagePayload(conversationId!!, msgToSend, fileUrlToSend))
                                        } catch (e: Exception) {
                                            e.printStackTrace()
                                        } finally {
                                            isSending = false
                                        }
                                    }
                                }
                            }
                        ),
                        modifier = Modifier.weight(1f)
                    )

                    Spacer(modifier = Modifier.width(8.dp))

                    IconButton(
                        onClick = {
                            if ((inputMessage.isNotBlank() || uploadedImageUrl != null) && conversationId != null && !isUploadingImage) {
                                val msgToSend = inputMessage.trim()
                                val fileUrlToSend = uploadedImageUrl
                                inputMessage = ""
                                selectedImageUri = null
                                uploadedImageUrl = null
                                isSending = true
                                scope.launch {
                                    try {
                                        val api = NetworkClient.getApiService(context)
                                        api.sendMessage(SendMessagePayload(conversationId!!, msgToSend, fileUrlToSend))
                                    } catch (e: Exception) {
                                        e.printStackTrace()
                                    } finally {
                                        isSending = false
                                    }
                                }
                            }
                        },
                        enabled = !isSending && !isUploadingImage && conversationId != null && (inputMessage.isNotBlank() || uploadedImageUrl != null),
                        colors = IconButtonDefaults.iconButtonColors(contentColor = MaterialTheme.colorScheme.primary),
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(12.dp))
                    ) {
                        Icon(imageVector = Icons.Filled.Send, contentDescription = "إرسال")
                    }
                }
            }
        }
    }
}

@Composable
fun ChatBubble(message: Message, isMe: Boolean, baseUrl: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = if (isMe) Arrangement.End else Arrangement.Start,
        verticalAlignment = Alignment.Bottom
    ) {
        if (!isMe) {
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .background(Color(0xFFD4AF37).copy(alpha = 0.2f), RoundedCornerShape(16.dp))
                    .border(1.dp, Gold, RoundedCornerShape(16.dp)),
                contentAlignment = Alignment.Center
            ) {
                Text(text = "🛠️", fontSize = 14.sp)
            }
            Spacer(modifier = Modifier.width(8.dp))
        }

        Card(
            shape = RoundedCornerShape(
                topStart = 16.dp,
                topEnd = 16.dp,
                bottomStart = if (isMe) 16.dp else 2.dp,
                bottomEnd = if (isMe) 2.dp else 16.dp
            ),
            colors = CardDefaults.cardColors(
                containerColor = if (isMe) Color(0xFFD4AF37) else Color(0xFF1E293B)
            ),
            modifier = Modifier.widthIn(max = 260.dp)
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                if (message.message.isNotEmpty()) {
                    Text(
                        text = message.message,
                        color = if (isMe) Color(0xFF0F172A) else Color.White,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Medium
                    )
                }

                if (!message.attachment_url.isNullOrBlank()) {
                    val imageUrl = if (message.attachment_url.startsWith("http")) {
                        message.attachment_url
                    } else {
                        "${baseUrl.trimEnd('/')}/${message.attachment_url.trimStart('/')}"
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    AsyncImage(
                        model = imageUrl,
                        contentDescription = "Attachment Image",
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(max = 180.dp)
                            .clip(RoundedCornerShape(8.dp)),
                        contentScale = androidx.compose.ui.layout.ContentScale.Crop
                    )
                }

                Spacer(modifier = Modifier.height(4.dp))
                
                val timeStr = try {
                    val timePart = message.created_at.substringAfter("T").substringBefore(".")
                    timePart.substringBeforeLast(":")
                } catch (e: Exception) {
                    ""
                }

                Text(
                    text = timeStr,
                    color = if (isMe) Color(0xFF475569) else Color(0xFF94A3B8),
                    fontSize = 9.sp,
                    modifier = Modifier.align(Alignment.End)
                )
            }
        }

        if (isMe) {
            Spacer(modifier = Modifier.width(8.dp))
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .background(Color(0xFF334155), RoundedCornerShape(16.dp))
                    .border(1.dp, Color(0xFF475569), RoundedCornerShape(16.dp)),
                contentAlignment = Alignment.Center
            ) {
                Text(text = "👤", fontSize = 14.sp)
            }
        }
    }
}

// Helper to convert URI to MultipartBody.Part for file upload
fun getMultipartPartFromUri(context: android.content.Context, uri: Uri): MultipartBody.Part? {
    try {
        val contentResolver = context.contentResolver
        val cursor = contentResolver.query(uri, null, null, null, null)
        val name = cursor?.use {
            if (it.moveToFirst()) {
                val idx = it.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
                if (idx != -1) it.getString(idx) else null
            } else null
        } ?: "upload.png"
        
        val file = File(context.cacheDir, name)
        val inputStream = contentResolver.openInputStream(uri) ?: return null
        val outputStream = FileOutputStream(file)
        inputStream.use { input ->
            outputStream.use { output ->
                input.copyTo(output)
            }
        }
        val requestFile = file.asRequestBody("image/*".toMediaTypeOrNull())
        return MultipartBody.Part.createFormData("file", file.name, requestFile)
    } catch (e: Exception) {
        e.printStackTrace()
        return null
    }
}
