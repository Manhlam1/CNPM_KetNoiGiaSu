package com.tutorhub.android.ui.screens.tutors

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tutorhub.android.data.model.Booking
import com.tutorhub.android.data.model.Review
import com.tutorhub.android.data.model.Slot
import com.tutorhub.android.data.model.Tutor
import com.tutorhub.android.ui.components.*
import com.tutorhub.android.ui.theme.Star
import com.tutorhub.android.util.Format

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TutorDetailScreen(
    vm: TutorDetailViewModel,
    onBack: () -> Unit,
    onBooked: (Booking) -> Unit,
    onOpenChat: (Long) -> Unit,
) {
    val snackbar = remember { SnackbarHostState() }
    var selectedSlot by remember { mutableStateOf<Slot?>(null) }

    LaunchedEffect(vm.message) {
        vm.message?.let { snackbar.showSnackbar(it); vm.message = null }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Hồ sơ gia sư") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { padding ->
        Box(Modifier.padding(padding)) {
            StateContent(vm.state, onRetry = vm::load) { tutor ->
                LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    item { Header(tutor, vm.avatar(tutor.avatarUrl)) }
                    if (vm.isStudent) {
                        item {
                            OutlinedButton(
                                onClick = { vm.startChat(tutor.userId, onOpenChat) },
                                enabled = !vm.busy,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Icon(Icons.AutoMirrored.Outlined.Chat, null)
                                Spacer(Modifier.width(8.dp))
                                Text("Nhắn tin với gia sư")
                            }
                        }
                    }
                    item { SectionTitle("Lịch trống") }
                    item {
                        if (vm.slots.isEmpty()) {
                            Text("Gia sư chưa mở lịch trống trong thời gian tới.", color = MaterialTheme.colorScheme.outline)
                        } else {
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(vm.slots, key = { it.id }) { slot ->
                                    SlotCard(slot, enabled = vm.isStudent) { selectedSlot = slot }
                                }
                            }
                        }
                        if (!vm.isStudent) {
                            Text(
                                "Chỉ tài khoản học viên mới đặt lịch được.",
                                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                            )
                        }
                    }
                    tutor.bio?.takeIf { it.isNotBlank() }?.let { bio ->
                        item { SectionTitle("Giới thiệu") }
                        item { Text(bio) }
                    }
                    item { SectionTitle("Thông tin") }
                    item {
                        Column {
                            tutor.education?.let { InfoRow("Học vấn", it) }
                            InfoRow("Kinh nghiệm", "${tutor.experienceYears} năm")
                            InfoRow("Hình thức", Format.teachingMode(tutor.teachingMode))
                            InfoRow("Khu vực", listOfNotNull(tutor.area, tutor.city).joinToString(", "))
                            InfoRow("Cấp học", tutor.levels.joinToString(", "))
                            InfoRow("Đã dạy", "${tutor.completedLessons} buổi")
                        }
                    }
                    if (tutor.certificates.isNotEmpty()) {
                        item { SectionTitle("Chứng chỉ") }
                        items(tutor.certificates, key = { "c${it.id}" }) { c ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Outlined.WorkspacePremium, null, tint = MaterialTheme.colorScheme.primary)
                                Spacer(Modifier.width(8.dp))
                                Text(c.title)
                            }
                        }
                    }
                    item { SectionTitle("Đánh giá (${tutor.ratingCount})") }
                    if (vm.reviews.isEmpty()) {
                        item { Text("Chưa có đánh giá.", color = MaterialTheme.colorScheme.outline) }
                    }
                    items(vm.reviews, key = { "r${it.id}" }) { ReviewItem(it) }
                }
            }
        }
    }

    val tutor = (vm.state as? com.tutorhub.android.ui.UiState.Success)?.data
    val slot = selectedSlot
    if (slot != null && tutor != null) {
        BookingDialog(
            tutor = tutor,
            slot = slot,
            busy = vm.busy,
            onDismiss = { selectedSlot = null },
            onConfirm = { subjectId, note ->
                vm.book(slot, subjectId, note) {
                    selectedSlot = null
                    onBooked(it)
                }
            },
        )
    }
}

@Composable
private fun Header(tutor: Tutor, avatarUrl: String?) = Column {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Avatar(tutor.fullName, avatarUrl, 80.dp)
        Spacer(Modifier.width(16.dp))
        Column {
            Text(tutor.fullName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            RatingText(tutor.ratingAvg, tutor.ratingCount)
            Text("${Format.money(tutor.hourlyRate)}/giờ", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
        }
    }
    tutor.headline?.let {
        Spacer(Modifier.height(8.dp))
        Text(it, style = MaterialTheme.typography.bodyMedium)
    }
    Spacer(Modifier.height(8.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { tutor.subjects.forEach { Pill(it.name) } }
}

@Composable
private fun SlotCard(slot: Slot, enabled: Boolean, onClick: () -> Unit) {
    OutlinedCard(Modifier.width(150.dp).clickable(enabled = enabled, onClick = onClick)) {
        Column(Modifier.padding(12.dp)) {
            Text(Format.date(slot.startAt), fontWeight = FontWeight.SemiBold)
            Text("${Format.time(slot.startAt)} - ${Format.time(slot.endAt)}", style = MaterialTheme.typography.bodySmall)
            Spacer(Modifier.height(4.dp))
            Text(Format.money(slot.price), color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun ReviewItem(review: Review) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
        Column(Modifier.padding(12.dp).fillMaxWidth()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(review.student?.fullName ?: "Học viên", fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                repeat(review.rating) { Icon(Icons.Filled.Star, null, tint = Star, modifier = Modifier.size(14.dp)) }
            }
            Text(Format.date(review.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.outline)
            review.comment?.let { Text(it, modifier = Modifier.padding(top = 4.dp)) }
            review.tutorReply?.let {
                Text("Gia sư phản hồi: $it", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.primary)
            }
        }
    }
}

@Composable
private fun BookingDialog(tutor: Tutor, slot: Slot, busy: Boolean, onDismiss: () -> Unit, onConfirm: (Long?, String) -> Unit) {
    var subjectId by remember { mutableStateOf(tutor.subjects.firstOrNull()?.id) }
    var note by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Đặt buổi học") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                InfoRow("Gia sư", tutor.fullName)
                InfoRow("Thời gian", Format.range(slot.startAt, slot.endAt))
                InfoRow("Học phí", Format.money(slot.price))
                Text("Môn học", style = MaterialTheme.typography.labelLarge)
                tutor.subjects.forEach { s ->
                    Row(Modifier.fillMaxWidth().clickable { subjectId = s.id }, verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = subjectId == s.id, onClick = { subjectId = s.id })
                        Text(s.name)
                    }
                }
                OutlinedTextField(note, { note = it }, label = { Text("Ghi chú cho gia sư") }, modifier = Modifier.fillMaxWidth(), maxLines = 3)
                Text(
                    "Sau khi đặt, bạn có 15 phút để thanh toán. Học phí được TutorHub giữ và chỉ chuyển cho gia sư khi bạn xác nhận buổi học.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                )
            }
        },
        confirmButton = {
            Button(onClick = { onConfirm(subjectId, note) }, enabled = !busy) { Text(if (busy) "Đang đặt..." else "Đặt lịch") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Hủy") } },
    )
}
