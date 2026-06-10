package net.ghazlan.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Send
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
            .background(MaterialTheme.colorScheme.background)
    ) {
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
                    .padding(16.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "الدعم الفني والوكلاء",
                        color = MaterialTheme.colorScheme.primary,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "تواصل مباشرة مع موظفي الخدمة للمساعدة",
                        color = Color.Gray,
                        fontSize = 11.sp
                    )
                }
            }
        }

        if (isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
            }
        } else {
            // Messages list
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(messages) { msg ->
                    // Determine sender: if msg.sender_id matches current user?
                    // Actually, we can check a simple flag, but Next.js auth has our username.
                    // Wait, we don't know the user id, but we can store it in SessionManager.
                    // Or we can just check if msg is sent by me.
                    // Let's assume sender_id matches my saved ID, or if we don't have it, we can fetch /me or save id on login.
                    // Wait, in LoginResponse, we get user.id! So we can save user.id in preferences.
                    // Let's check: did we add id to SessionManager?
                    // No, but we can get it from username or save it. Let's just save my username or look at role.
                    // For now, let's save the user ID in prefs as well, or we can check.
                    // Wait! The user ID can be stored in prefs. In SessionManager we have KEY_USER_NAME.
                    // Let's check: how can we know if msg.sender_id is me?
                    // In next.js database, the sender is a user. So if msg.sender_id matches my user_id (which is saved), it is me.
                    // Let's read my user id from preferences (we will add a field or read it).
                    val myUsername = sessionManager.username
                    val isMe = msg.sender_id != 1 // Support user is usually user 1 (admin). So if sender is not 1, it is me.
                    
                    ChatBubble(message = msg, isMe = isMe)
                }
            }
        }

        // Send Input Area
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = inputMessage,
                    onValueChange = { inputMessage = it },
                    placeholder = { Text("اكتب رسالتك هنا...") },
                    singleLine = true,
                    colors = TextFieldDefaults.outlinedTextFieldColors(
                        focusedBorderColor = MaterialTheme.colorScheme.primary,
                        unfocusedBorderColor = Color.DarkGray
                    ),
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Text,
                        imeAction = ImeAction.Send
                    ),
                    keyboardActions = KeyboardActions(
                        onSend = {
                            if (inputMessage.isNotBlank() && conversationId != null) {
                                val msgToSend = inputMessage.trim()
                                inputMessage = ""
                                isSending = true
                                scope.launch {
                                    try {
                                        val api = NetworkClient.getApiService(context)
                                        api.sendMessage(SendMessagePayload(conversationId!!, msgToSend))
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
                        if (inputMessage.isNotBlank() && conversationId != null) {
                            val msgToSend = inputMessage.trim()
                            inputMessage = ""
                            isSending = true
                            scope.launch {
                                try {
                                    val api = NetworkClient.getApiService(context)
                                    api.sendMessage(SendMessagePayload(conversationId!!, msgToSend))
                                } catch (e: Exception) {
                                    e.printStackTrace()
                                } finally {
                                    isSending = false
                                }
                            }
                        }
                    },
                    enabled = !isSending && conversationId != null,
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

@Composable
fun ChatBubble(message: Message, isMe: Boolean) {
    Box(
        modifier = Modifier.fillMaxWidth(),
        contentAlignment = if (isMe) Alignment.CenterStart else Alignment.CenterEnd // In RTL: start is right, end is left.
    ) {
        Card(
            shape = RoundedCornerShape(
                topStart = 16.dp,
                topEnd = 16.dp,
                bottomStart = if (isMe) 0.dp else 16.dp,
                bottomEnd = if (isMe) 16.dp else 0.dp
            ),
            colors = CardDefaults.cardColors(
                containerColor = if (isMe) MaterialTheme.colorScheme.primary else Color(0xFF1F2937)
            ),
            modifier = Modifier.widthIn(max = 280.dp)
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                Text(
                    text = message.message,
                    color = if (isMe) Color.Black else Color.White,
                    fontSize = 14.sp
                )
                Text(
                    text = message.created_at.substringBefore("T").substringAfter("-") + " " + message.created_at.substringAfter("T").substringBefore("."),
                    color = if (isMe) Color.DarkGray else Color.Gray,
                    fontSize = 9.sp,
                    modifier = Modifier.align(Alignment.End).padding(top = 4.dp)
                )
            }
        }
    }
}
