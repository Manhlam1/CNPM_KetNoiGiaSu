package com.tutorhub.android.ui.screens.chat

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tutorhub.android.data.model.ChatMessage
import com.tutorhub.android.data.model.Conversation
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.UiState
import com.tutorhub.android.ui.components.*
import com.tutorhub.android.ui.toUiState
import com.tutorhub.android.util.Format
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

// ======================= ViewModel =======================

class ConversationListViewModel(private val repo: TutorHubRepository) : ViewModel() {
    var state by mutableStateOf<UiState<List<Conversation>>>(UiState.Loading)
        private set

    fun load(showLoading: Boolean = true) {
        if (showLoading) state = UiState.Loading
        viewModelScope.launch { state = repo.conversations().toUiState() }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}

/**
 * Màn hình chat. Backend có Socket.IO (realtime.gateway.ts) cho bản web;
 * để đơn giản app hỏi lại tin nhắn mới mỗi 3 giây (polling).
 */
class ChatViewModel(private val repo: TutorHubRepository, private val conversationId: Long) : ViewModel() {
    var conversation by mutableStateOf<Conversation?>(null)
        private set
    var messages by mutableStateOf<List<ChatMessage>>(emptyList())
        private set
    var loading by mutableStateOf(true)
        private set
    var error by mutableStateOf<String?>(null)
    var sending by mutableStateOf(false)
        private set

    val myId: Long? get() = repo.session.user.value?.id

    init {
        viewModelScope.launch {
            repo.conversation(conversationId).onSuccess { conversation = it }
            refresh()
            loading = false
            while (isActive) {
                delay(3000)
                refresh()
            }
        }
    }

    private suspend fun refresh() {
        repo.messages(conversationId)
            .onSuccess { list ->
                val sorted = list.sortedBy { it.id }
                if (sorted.lastOrNull()?.id != messages.lastOrNull()?.id || sorted.size != messages.size) {
                    messages = sorted
                    repo.markConversationRead(conversationId)
                }
                error = null
            }
            .onFailure { if (messages.isEmpty()) error = it.message }
    }

    fun send(text: String, onSent: () -> Unit) {
        val content = text.trim()
        if (content.isEmpty() || sending) return
        sending = true
        viewModelScope.launch {
            repo.sendMessage(conversationId, content)
                .onSuccess {
                    messages = messages + it
                    onSent()
                }
                .onFailure { error = it.message }
            sending = false
        }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}

// ======================= Danh sách hội thoại =======================

@Composable
fun ConversationListScreen(vm: ConversationListViewModel, onOpen: (Long) -> Unit) {
    // Tải lại mỗi khi quay về màn hình này
    LaunchedEffect(Unit) { vm.load() }
    StateContent(vm.state, onRetry = { vm.load() }) { list ->
        if (list.isEmpty()) {
            EmptyBox("Chưa có hội thoại. Mở hồ sơ gia sư hoặc buổi học để bắt đầu nhắn tin.")
        } else {
            LazyColumn {
                items(list, key = { it.id }) { c ->
                    ListItem(
                        modifier = Modifier.clickable { onOpen(c.id) },
                        leadingContent = { Avatar(c.other.fullName, vm.avatar(c.other.avatarUrl)) },
                        headlineContent = {
                            Text(c.other.fullName, fontWeight = if (c.unread > 0) FontWeight.Bold else FontWeight.Normal)
                        },
                        supportingContent = {
                            Text(c.lastMessagePreview ?: "Chưa có tin nhắn", maxLines = 1, overflow = TextOverflow.Ellipsis)
                        },
                        trailingContent = {
                            Column(horizontalAlignment = Alignment.End) {
                                Text(Format.short(c.lastMessageAt), style = MaterialTheme.typography.labelSmall)
                                if (c.unread > 0) {
                                    Spacer(Modifier.height(4.dp))
                                    Badge { Text("${c.unread}") }
                                }
                            }
                        },
                    )
                    HorizontalDivider()
                }
            }
        }
    }
}

// ======================= Màn hình chat =======================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatScreen(vm: ChatViewModel, onBack: () -> Unit) {
    var input by remember { mutableStateOf("") }
    val listState = rememberLazyListState()

    LaunchedEffect(vm.messages.size) {
        if (vm.messages.isNotEmpty()) listState.animateScrollToItem(vm.messages.lastIndex)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    val other = vm.conversation?.other
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (other != null) {
                            Avatar(other.fullName, vm.avatar(other.avatarUrl), 36.dp)
                            Spacer(Modifier.width(10.dp))
                            Column {
                                Text(other.fullName, style = MaterialTheme.typography.titleMedium)
                                Text(if (other.role == "TUTOR") "Gia sư" else "Học viên", style = MaterialTheme.typography.labelSmall)
                            }
                        } else Text("Tin nhắn")
                    }
                },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
        bottomBar = {
            Surface(tonalElevation = 3.dp) {
                Row(
                    Modifier.fillMaxWidth().navigationBarsPadding().imePadding().padding(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedTextField(
                        value = input, onValueChange = { if (it.length <= 2000) input = it },
                        placeholder = { Text("Nhập tin nhắn...") },
                        modifier = Modifier.weight(1f), maxLines = 4,
                    )
                    IconButton(onClick = { vm.send(input) { input = "" } }, enabled = input.isNotBlank() && !vm.sending) {
                        Icon(Icons.AutoMirrored.Filled.Send, "Gửi", tint = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        },
    ) { padding ->
        Box(Modifier.padding(padding).fillMaxSize()) {
            when {
                vm.loading -> LoadingBox()
                vm.error != null && vm.messages.isEmpty() -> ErrorBox(vm.error ?: "")
                vm.messages.isEmpty() -> EmptyBox("Hãy gửi lời chào đầu tiên 👋")
                else -> LazyColumn(state = listState, contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(vm.messages, key = { it.id }) { m -> MessageBubble(m, mine = m.senderId == vm.myId) }
                }
            }
        }
    }
}

@Composable
private fun MessageBubble(m: ChatMessage, mine: Boolean) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = if (mine) Arrangement.End else Arrangement.Start) {
        Column(
            Modifier
                .widthIn(max = 280.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(if (mine) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant)
                .padding(horizontal = 12.dp, vertical = 8.dp),
        ) {
            Text(m.content, color = if (mine) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant)
            Text(
                Format.short(m.createdAt) + if (mine && m.readAt != null) " · Đã xem" else "",
                style = MaterialTheme.typography.labelSmall,
                color = (if (mine) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant).copy(alpha = 0.7f),
            )
        }
    }
}
