package com.tutorhub.android.ui.screens.bookings

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Error
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.StarBorder
import androidx.compose.material.icons.outlined.CreditCard
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tutorhub.android.data.model.Booking
import com.tutorhub.android.data.model.BookingStatus
import com.tutorhub.android.ui.components.*
import com.tutorhub.android.ui.theme.Danger
import com.tutorhub.android.ui.theme.Star
import com.tutorhub.android.ui.theme.Success
import com.tutorhub.android.util.Format

// ======================= Danh sách =======================

@Composable
fun BookingListScreen(vm: BookingListViewModel, onBookingClick: (Long) -> Unit) {
    Column(Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = vm.tab) {
            vm.tabs.forEachIndexed { i, (_, label) ->
                Tab(selected = vm.tab == i, onClick = { vm.selectTab(i) }, text = { Text(label) })
            }
        }
        StateContent(vm.state, onRetry = vm::load) { list ->
            if (list.isEmpty()) {
                EmptyBox(
                    when (vm.tab) {
                        0 -> if (vm.isTutor) "Chưa có buổi học sắp tới." else "Chưa có buổi học sắp tới. Vào tab Gia sư để đặt lịch nhé!"
                        1 -> "Không có buổi nào cần bạn xử lý."
                        else -> "Chưa có buổi học nào đã qua."
                    },
                )
            } else {
                LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(list, key = { it.id }) { b -> BookingCard(b, vm.isTutor, vm.avatar(if (vm.isTutor) b.student?.avatarUrl else b.tutor?.avatarUrl)) { onBookingClick(b.id) } }
                }
            }
        }
    }
}

@Composable
private fun BookingCard(b: Booking, isTutor: Boolean, avatarUrl: String?, onClick: () -> Unit) {
    val otherName = (if (isTutor) b.student?.fullName else b.tutor?.fullName) ?: ""
    ElevatedCard(Modifier.fillMaxWidth().clickable(onClick = onClick)) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Avatar(otherName, avatarUrl, 44.dp)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(otherName, fontWeight = FontWeight.SemiBold)
                Text(listOfNotNull(b.subject?.name, b.code).joinToString(" · "), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                Text(Format.range(b.startAt, b.endAt), style = MaterialTheme.typography.bodySmall)
            }
            Column(horizontalAlignment = Alignment.End) {
                BookingStatusPill(b.status)
                Spacer(Modifier.height(4.dp))
                Text(Format.money(b.price), fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            }
        }
    }
}

// ======================= Chi tiết =======================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BookingDetailScreen(vm: BookingDetailViewModel, onBack: () -> Unit, onPay: (Long) -> Unit, onOpenChat: (Long) -> Unit) {
    val snackbar = remember { SnackbarHostState() }
    var showCancel by remember { mutableStateOf(false) }
    var showReview by remember { mutableStateOf(false) }
    var showConfirm by remember { mutableStateOf(false) }

    LaunchedEffect(vm.message) { vm.message?.let { snackbar.showSnackbar(it); vm.message = null } }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Chi tiết buổi học") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { padding ->
        Box(Modifier.padding(padding)) {
            StateContent(vm.state, onRetry = vm::load) { b ->
                val a = b.actions
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(b.code, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        BookingStatusPill(b.status)
                    }
                    ElevatedCard {
                        Column(Modifier.padding(16.dp)) {
                            InfoRow("Gia sư", b.tutor?.fullName ?: "")
                            InfoRow("Học viên", b.student?.fullName ?: "")
                            InfoRow("Môn học", b.subject?.name ?: "Chưa chọn")
                            InfoRow("Thời gian", Format.range(b.startAt, b.endAt))
                            InfoRow("Học phí", Format.money(b.price))
                            b.note?.let { InfoRow("Ghi chú", it) }
                            b.paidAt?.let { InfoRow("Đã thanh toán", Format.dateTime(it)) }
                            b.tutorMarkedTaughtAt?.let { InfoRow("Gia sư báo dạy", Format.dateTime(it)) }
                            b.completedAt?.let { InfoRow("Hoàn tất", Format.dateTime(it)) }
                            b.cancelledAt?.let { InfoRow("Đã hủy", Format.dateTime(it)) }
                            b.cancelReason?.let { InfoRow("Lý do hủy", it) }
                            if (b.refundAmount > 0) InfoRow("Hoàn tiền", Format.money(b.refundAmount))
                        }
                    }

                    StatusHint(b, vm.isTutor)

                    if (a.canPay) {
                        Button(onClick = { onPay(b.id) }, modifier = Modifier.fillMaxWidth(), enabled = !vm.busy) {
                            Icon(Icons.Outlined.CreditCard, null); Spacer(Modifier.width(8.dp)); Text("Thanh toán ${Format.money(b.price)}")
                        }
                    }
                    if (a.canMarkTaught) {
                        Button(onClick = vm::markTaught, modifier = Modifier.fillMaxWidth(), enabled = !vm.busy) { Text("Báo đã dạy xong") }
                    }
                    if (a.canConfirm) {
                        Button(onClick = { showConfirm = true }, modifier = Modifier.fillMaxWidth(), enabled = !vm.busy) { Text("Xác nhận buổi học hoàn tất") }
                    }
                    if (a.canReview) {
                        OutlinedButton(onClick = { showReview = true }, modifier = Modifier.fillMaxWidth(), enabled = !vm.busy) { Text("Đánh giá gia sư") }
                    }
                    if (a.canChat) {
                        val otherId = if (vm.isTutor) b.student?.id else b.tutor?.userId
                        if (otherId != null) {
                            OutlinedButton(onClick = { vm.startChat(otherId, onOpenChat) }, modifier = Modifier.fillMaxWidth(), enabled = !vm.busy) {
                                Icon(Icons.AutoMirrored.Outlined.Chat, null); Spacer(Modifier.width(8.dp))
                                Text(if (vm.isTutor) "Nhắn tin với học viên" else "Nhắn tin với gia sư")
                            }
                        }
                    }
                    if (a.canCancel) {
                        TextButton(
                            onClick = { showCancel = true }, modifier = Modifier.fillMaxWidth(), enabled = !vm.busy,
                            colors = ButtonDefaults.textButtonColors(contentColor = Danger),
                        ) { Text("Hủy buổi học") }
                    }
                    if (a.canDispute) {
                        Text(
                            "Có vấn đề với buổi học? Bạn có thể gửi khiếu nại trên bản web TutorHub.",
                            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                        )
                    }
                }

                if (showCancel) CancelDialog(a.cancelRefundPercent, onDismiss = { showCancel = false }) { reason ->
                    showCancel = false; vm.cancel(reason)
                }
                if (showReview) ReviewDialog(onDismiss = { showReview = false }) { rating, comment ->
                    showReview = false; vm.review(rating, comment)
                }
                if (showConfirm) AlertDialog(
                    onDismissRequest = { showConfirm = false },
                    title = { Text("Xác nhận hoàn tất?") },
                    text = { Text("Học phí ${Format.money(b.price)} sẽ được chuyển cho gia sư. Chỉ xác nhận khi buổi học đã diễn ra.") },
                    confirmButton = { Button(onClick = { showConfirm = false; vm.confirm() }) { Text("Xác nhận") } },
                    dismissButton = { TextButton(onClick = { showConfirm = false }) { Text("Để sau") } },
                )
            }
        }
    }
}

@Composable
private fun StatusHint(b: Booking, isTutor: Boolean) {
    val text = when (b.status) {
        BookingStatus.PENDING_PAYMENT -> if (isTutor) "Đang chờ học viên thanh toán." else "Hãy thanh toán trước ${Format.time(b.holdExpiresAt)} để giữ lịch."
        BookingStatus.CONFIRMED -> if (isTutor) "Học viên đã thanh toán. Sau buổi học hãy bấm \"Báo đã dạy xong\"." else "Đã thanh toán, TutorHub đang giữ học phí đến khi bạn xác nhận buổi học."
        BookingStatus.AWAITING_CONFIRMATION -> if (isTutor) "Đang chờ học viên xác nhận. Hệ thống tự xác nhận lúc ${Format.dateTime(b.autoReleaseAt)}." else "Gia sư đã báo dạy xong. Hãy xác nhận nếu buổi học đã diễn ra (tự xác nhận lúc ${Format.dateTime(b.autoReleaseAt)})."
        BookingStatus.DISPUTED -> "Buổi học đang được quản trị viên xem xét khiếu nại."
        else -> null
    } ?: return
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
        Text(text, Modifier.padding(12.dp), color = MaterialTheme.colorScheme.onPrimaryContainer, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun CancelDialog(refundPercent: Int?, onDismiss: () -> Unit, onConfirm: (String) -> Unit) {
    var reason by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Hủy buổi học?") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (refundPercent != null) Text("Bạn sẽ được hoàn $refundPercent% học phí vào ví.")
                OutlinedTextField(reason, { reason = it }, label = { Text("Lý do (không bắt buộc)") }, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            Button(onClick = { onConfirm(reason) }, colors = ButtonDefaults.buttonColors(containerColor = Danger)) { Text("Hủy buổi") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Không") } },
    )
}

@Composable
private fun ReviewDialog(onDismiss: () -> Unit, onSubmit: (Int, String) -> Unit) {
    var rating by remember { mutableStateOf(5) }
    var comment by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Đánh giá gia sư") },
        text = {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Row {
                    (1..5).forEach { i ->
                        IconButton(onClick = { rating = i }) {
                            Icon(if (i <= rating) Icons.Filled.Star else Icons.Filled.StarBorder, "$i sao", tint = Star, modifier = Modifier.size(32.dp))
                        }
                    }
                }
                OutlinedTextField(comment, { comment = it }, label = { Text("Nhận xét") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
            }
        },
        confirmButton = { Button(onClick = { onSubmit(rating, comment) }) { Text("Gửi đánh giá") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Hủy") } },
    )
}

// ======================= Thanh toán (cổng giả lập) =======================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PaymentScreen(vm: PaymentViewModel, onBack: () -> Unit, onDone: () -> Unit) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Thanh toán") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
    ) { padding ->
        Box(Modifier.padding(padding)) {
            val result = vm.result
            if (result != null) {
                Column(
                    Modifier.fillMaxSize().padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Icon(
                        if (result) Icons.Filled.CheckCircle else Icons.Filled.Error, null,
                        tint = if (result) Success else Danger, modifier = Modifier.size(72.dp),
                    )
                    Spacer(Modifier.height(16.dp))
                    Text(if (result) "Thanh toán thành công!" else "Thanh toán thất bại", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Text(
                        if (result) "TutorHub đang giữ học phí. Sau buổi học, hãy xác nhận hoàn tất để gia sư nhận tiền." else "Bạn có thể thử thanh toán lại trước khi hết thời gian giữ lịch.",
                        textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp),
                    )
                    Spacer(Modifier.height(24.dp))
                    if (result) {
                        Button(onClick = onDone, modifier = Modifier.fillMaxWidth()) { Text("Xem buổi học") }
                    } else {
                        Button(onClick = { vm.start(); vm.resetResult() }, modifier = Modifier.fillMaxWidth()) { Text("Thử lại") }
                        TextButton(onClick = onDone) { Text("Để sau") }
                    }
                }
                return@Box
            }
            StateContent(vm.state, onRetry = vm::start) { info ->
                Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                        Column(Modifier.padding(16.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("Số tiền", color = MaterialTheme.colorScheme.onPrimaryContainer)
                            Text(Format.money(info.amount), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onPrimaryContainer)
                        }
                    }
                    ElevatedCard {
                        Column(Modifier.padding(16.dp)) {
                            InfoRow("Mã buổi học", info.bookingCode ?: "")
                            InfoRow("Gia sư", info.tutorName ?: "")
                            info.subject?.let { InfoRow("Môn học", it) }
                            InfoRow("Thời gian", Format.range(info.startAt, info.endAt))
                            InfoRow("Mã giao dịch", info.txnRef)
                            InfoRow("Giữ lịch đến", Format.time(info.holdExpiresAt))
                        }
                    }
                    Text(
                        "Đây là cổng thanh toán giả lập (MOCK) của backend demo, không trừ tiền thật.",
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                    )
                    vm.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                    Button(onClick = { vm.complete(true) }, enabled = !vm.busy, modifier = Modifier.fillMaxWidth().height(48.dp)) {
                        Text(if (vm.busy) "Đang xử lý..." else "Thanh toán thành công")
                    }
                    OutlinedButton(onClick = { vm.complete(false) }, enabled = !vm.busy, modifier = Modifier.fillMaxWidth()) {
                        Text("Mô phỏng thanh toán thất bại")
                    }
                }
            }
        }
    }
}
