package com.tutorhub.android.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import com.tutorhub.android.data.model.NotificationCounts
import com.tutorhub.android.data.model.Role
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.screens.bookings.BookingListScreen
import com.tutorhub.android.ui.screens.bookings.BookingListViewModel
import com.tutorhub.android.ui.screens.chat.ConversationListScreen
import com.tutorhub.android.ui.screens.chat.ConversationListViewModel
import com.tutorhub.android.ui.screens.profile.ProfileScreen
import com.tutorhub.android.ui.screens.profile.ProfileViewModel
import com.tutorhub.android.ui.screens.tutors.TutorListScreen
import com.tutorhub.android.ui.screens.tutors.TutorListViewModel
import com.tutorhub.android.ui.screens.wallet.WalletScreen
import com.tutorhub.android.ui.screens.wallet.WalletViewModel
import kotlinx.coroutines.delay

private data class Tab(val title: String, val selectedIcon: ImageVector, val icon: ImageVector)

/** Màn hình chính có thanh điều hướng dưới: Gia sư · Lịch học · Tin nhắn · Ví · Tài khoản */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen(
    repo: TutorHubRepository,
    onTutorClick: (Long) -> Unit,
    onBookingClick: (Long) -> Unit,
    onConversationClick: (Long) -> Unit,
    onNotifications: () -> Unit,
) {
    val user by repo.session.user.collectAsState()
    val isTutor = user?.role == Role.TUTOR

    // Gia sư không cần tab tìm gia sư -> mở mặc định ở tab Lịch học
    val tabs = listOf(
        Tab("Gia sư", Icons.Filled.Search, Icons.Outlined.Search),
        Tab("Lịch học", Icons.Filled.CalendarMonth, Icons.Outlined.CalendarMonth),
        Tab("Tin nhắn", Icons.AutoMirrored.Filled.Chat, Icons.AutoMirrored.Outlined.Chat),
        Tab("Ví", Icons.Filled.AccountBalanceWallet, Icons.Outlined.AccountBalanceWallet),
        Tab("Tài khoản", Icons.Filled.Person, Icons.Outlined.Person),
    )
    var selected by rememberSaveable { mutableIntStateOf(if (isTutor) 1 else 0) }

    // Số thông báo / tin nhắn chưa đọc, cập nhật mỗi 30 giây
    var counts by remember { mutableStateOf(NotificationCounts()) }
    LaunchedEffect(Unit) {
        while (true) {
            repo.notificationCounts().onSuccess { counts = it }
            delay(30_000)
        }
    }

    val tutorsVm: TutorListViewModel = viewModel { TutorListViewModel(repo) }
    val bookingsVm: BookingListViewModel = viewModel { BookingListViewModel(repo) }
    val chatsVm: ConversationListViewModel = viewModel { ConversationListViewModel(repo) }
    val walletVm: WalletViewModel = viewModel { WalletViewModel(repo) }
    val profileVm: ProfileViewModel = viewModel { ProfileViewModel(repo) }

    // Mỗi lần mở tab (hoặc quay lại từ màn khác) thì tải lại dữ liệu mới nhất
    LaunchedEffect(selected) {
        when (selected) {
            1 -> bookingsVm.load()
            3 -> walletVm.load()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (selected == 0) "Tìm gia sư" else tabs[selected].title) },
                actions = {
                    IconButton(onClick = onNotifications) {
                        BadgedBox(badge = { if (counts.notifications > 0) Badge { Text("${counts.notifications}") } }) {
                            Icon(Icons.Outlined.Notifications, "Thông báo")
                        }
                    }
                },
            )
        },
        bottomBar = {
            NavigationBar {
                tabs.forEachIndexed { i, tab ->
                    if (i == 0 && isTutor) return@forEachIndexed
                    NavigationBarItem(
                        selected = selected == i,
                        onClick = { selected = i },
                        icon = {
                            BadgedBox(badge = { if (i == 2 && counts.messages > 0) Badge { Text("${counts.messages}") } }) {
                                Icon(if (selected == i) tab.selectedIcon else tab.icon, tab.title)
                            }
                        },
                        label = { Text(tab.title) },
                    )
                }
            }
        },
    ) { padding ->
        androidx.compose.foundation.layout.Box(Modifier.padding(padding)) {
            when (selected) {
                0 -> TutorListScreen(tutorsVm, onTutorClick)
                1 -> BookingListScreen(bookingsVm, onBookingClick)
                2 -> ConversationListScreen(chatsVm) { id ->
                    onConversationClick(id)
                }
                3 -> WalletScreen(walletVm)
                4 -> ProfileScreen(profileVm)
            }
        }
    }
}
