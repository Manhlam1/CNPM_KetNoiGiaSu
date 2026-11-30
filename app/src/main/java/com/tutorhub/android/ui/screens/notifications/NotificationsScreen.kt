package com.tutorhub.android.ui.screens.notifications

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tutorhub.android.data.model.AppNotification
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.UiState
import com.tutorhub.android.ui.components.EmptyBox
import com.tutorhub.android.ui.components.StateContent
import com.tutorhub.android.ui.toUiState
import com.tutorhub.android.util.Format
import kotlinx.coroutines.launch

class NotificationsViewModel(private val repo: TutorHubRepository) : ViewModel() {
    var state by mutableStateOf<UiState<List<AppNotification>>>(UiState.Loading)
        private set

    init {
        load()
    }

    fun load() {
        viewModelScope.launch { state = repo.notifications().map { it.items }.toUiState() }
    }

    fun readAll() {
        viewModelScope.launch { repo.readAllNotifications(); load() }
    }

    fun open(n: AppNotification) {
        if (n.readAt == null) viewModelScope.launch { repo.readNotification(n.id); load() }
    }
}

/** Link của thông báo dạng /app/bookings/121 -> trả về id buổi học để mở trong app */
fun bookingIdFromLink(link: String?): Long? =
    link?.let { Regex("/bookings/(\\d+)").find(it)?.groupValues?.get(1)?.toLongOrNull() }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(vm: NotificationsViewModel, onBack: () -> Unit, onOpenBooking: (Long) -> Unit) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Thông báo") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
                actions = { IconButton(onClick = vm::readAll) { Icon(Icons.Filled.DoneAll, "Đánh dấu đã đọc tất cả") } },
            )
        },
    ) { padding ->
        Box(Modifier.padding(padding)) {
            StateContent(vm.state, onRetry = vm::load) { list ->
                if (list.isEmpty()) EmptyBox("Chưa có thông báo.")
                else LazyColumn {
                    items(list, key = { it.id }) { n ->
                        ListItem(
                            modifier = Modifier.clickable {
                                vm.open(n)
                                bookingIdFromLink(n.link)?.let(onOpenBooking)
                            },
                            leadingContent = {
                                Box(
                                    Modifier.size(10.dp).clip(CircleShape).background(
                                        if (n.readAt == null) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,
                                    ),
                                )
                            },
                            headlineContent = { Text(n.title, fontWeight = if (n.readAt == null) FontWeight.Bold else FontWeight.Normal) },
                            supportingContent = {
                                Column {
                                    n.body?.let { Text(it) }
                                    Text(Format.dateTime(n.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.outline)
                                }
                            },
                        )
                        HorizontalDivider()
                    }
                }
            }
        }
    }
}
