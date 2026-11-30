package com.tutorhub.android.ui.screens.wallet

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tutorhub.android.data.model.Role
import com.tutorhub.android.data.model.Wallet
import com.tutorhub.android.data.model.WalletTransaction
import com.tutorhub.android.data.model.Withdrawal
import com.tutorhub.android.data.model.WithdrawalRequest
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.UiState
import com.tutorhub.android.ui.components.EmptyBox
import com.tutorhub.android.ui.components.Pill
import com.tutorhub.android.ui.components.SectionTitle
import com.tutorhub.android.ui.components.StateContent
import com.tutorhub.android.ui.theme.Danger
import com.tutorhub.android.ui.theme.Success
import com.tutorhub.android.ui.theme.Warning
import com.tutorhub.android.ui.toUiState
import com.tutorhub.android.util.Format
import kotlinx.coroutines.launch

class WalletViewModel(private val repo: TutorHubRepository) : ViewModel() {
    var wallet by mutableStateOf<UiState<Wallet>>(UiState.Loading)
        private set
    var transactions by mutableStateOf<List<WalletTransaction>>(emptyList())
        private set
    var withdrawals by mutableStateOf<List<Withdrawal>>(emptyList())
        private set
    var busy by mutableStateOf(false)
        private set
    var message by mutableStateOf<String?>(null)

    val isTutor: Boolean get() = repo.session.user.value?.role == Role.TUTOR

    fun load() {
        viewModelScope.launch {
            wallet = repo.wallet().toUiState()
            repo.transactions().onSuccess { transactions = it.items }
            repo.withdrawals().onSuccess { withdrawals = it.items }
        }
    }

    fun withdraw(req: WithdrawalRequest, onDone: () -> Unit) {
        if (busy) return
        busy = true
        viewModelScope.launch {
            repo.requestWithdrawal(req)
                .onSuccess {
                    message = "Đã gửi yêu cầu rút ${Format.money(req.amount)}. Quản trị viên sẽ duyệt sớm."
                    onDone()
                    load()
                }
                .onFailure { message = it.message }
            busy = false
        }
    }
}

@Composable
fun WalletScreen(vm: WalletViewModel) {
    var showWithdraw by remember { mutableStateOf(false) }
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(vm.message) { vm.message?.let { snackbar.showSnackbar(it); vm.message = null } }

    Box(Modifier.fillMaxSize()) {
        StateContent(vm.wallet, onRetry = vm::load) { w ->
            LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary)) {
                        Column(Modifier.padding(20.dp).fillMaxWidth()) {
                            Text("Số dư khả dụng", color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.8f))
                            Text(Format.money(w.balance), style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onPrimary)
                            Spacer(Modifier.height(12.dp))
                            Button(
                                onClick = { showWithdraw = true },
                                enabled = w.balance > 0,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = MaterialTheme.colorScheme.onPrimary,
                                    contentColor = MaterialTheme.colorScheme.primary,
                                ),
                            ) { Text("Rút tiền") }
                        }
                    }
                }
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (vm.isTutor) {
                            StatCard("Tổng thu nhập", w.totalEarned, Modifier.weight(1f))
                            StatCard("Đang giữ", w.heldInEscrow, Modifier.weight(1f))
                        } else {
                            StatCard("Đã thanh toán", w.totalPaid, Modifier.weight(1f))
                            StatCard("Đang giữ", w.heldInEscrow, Modifier.weight(1f))
                        }
                    }
                }
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (!vm.isTutor) StatCard("Đã hoàn", w.totalRefunded, Modifier.weight(1f))
                        StatCard("Chờ rút", w.pendingWithdrawal, Modifier.weight(1f))
                        StatCard("Đã rút", w.withdrawn, Modifier.weight(1f))
                    }
                }
                item {
                    Text(
                        if (vm.isTutor) "Học phí được chuyển vào ví khi học viên xác nhận buổi học (đã trừ hoa hồng nền tảng)."
                        else "\"Đang giữ\" là học phí TutorHub giữ hộ đến khi bạn xác nhận buổi học. Tiền hoàn khi hủy buổi sẽ vào số dư.",
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                    )
                }

                if (vm.withdrawals.isNotEmpty()) {
                    item { SectionTitle("Yêu cầu rút tiền") }
                    items(vm.withdrawals, key = { "w${it.id}" }) { wd ->
                        ListItem(
                            headlineContent = { Text(Format.money(wd.amount), fontWeight = FontWeight.SemiBold) },
                            supportingContent = { Text("${wd.bankName ?: ""} · ${wd.bankAccount ?: ""}\n${Format.dateTime(wd.createdAt)}" + (wd.note?.let { "\n$it" } ?: "")) },
                            trailingContent = {
                                Pill(
                                    Format.withdrawalStatus(wd.status),
                                    when (wd.status) { "APPROVED" -> Success; "REJECTED" -> Danger; else -> Warning },
                                )
                            },
                        )
                    }
                }

                item { SectionTitle("Lịch sử giao dịch") }
                if (vm.transactions.isEmpty()) item { EmptyBox("Chưa có giao dịch nào.") }
                items(vm.transactions, key = { "t${it.id}" }) { t ->
                    ListItem(
                        headlineContent = { Text(Format.transactionType(t.type)) },
                        supportingContent = { Text((t.description ?: "") + "\n" + Format.dateTime(t.createdAt)) },
                        trailingContent = {
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    (if (t.amount > 0) "+" else "") + Format.money(t.amount),
                                    color = if (t.amount >= 0) Success else Danger, fontWeight = FontWeight.Bold,
                                )
                                Text("Số dư ${Format.money(t.balanceAfter)}", style = MaterialTheme.typography.labelSmall)
                            }
                        },
                    )
                    HorizontalDivider()
                }
            }

            if (showWithdraw) {
                WithdrawDialog(balance = w.balance, busy = vm.busy, onDismiss = { showWithdraw = false }) { req ->
                    vm.withdraw(req) { showWithdraw = false }
                }
            }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
    }
}

@Composable
private fun StatCard(label: String, value: Long?, modifier: Modifier = Modifier) {
    OutlinedCard(modifier) {
        Column(Modifier.padding(12.dp)) {
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.outline)
            Text(Format.money(value), fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun WithdrawDialog(balance: Long, busy: Boolean, onDismiss: () -> Unit, onSubmit: (WithdrawalRequest) -> Unit) {
    var amount by remember { mutableStateOf("") }
    var bankName by remember { mutableStateOf("") }
    var bankAccount by remember { mutableStateOf("") }
    var holder by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Rút tiền về ngân hàng") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Số dư: ${Format.money(balance)}", style = MaterialTheme.typography.bodySmall)
                OutlinedTextField(
                    amount, { amount = it.filter(Char::isDigit) }, label = { Text("Số tiền (đồng)") }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(bankName, { bankName = it }, label = { Text("Ngân hàng") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(
                    bankAccount, { bankAccount = it.filter(Char::isDigit) }, label = { Text("Số tài khoản") }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(holder, { holder = it.uppercase() }, label = { Text("Chủ tài khoản") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            Button(enabled = !busy, onClick = {
                val a = amount.toLongOrNull() ?: 0
                error = when {
                    a <= 0 -> "Nhập số tiền"
                    a > balance -> "Vượt quá số dư"
                    bankName.trim().length < 2 -> "Nhập tên ngân hàng"
                    !Regex("^\\d{6,20}$").matches(bankAccount) -> "Số tài khoản gồm 6-20 chữ số"
                    holder.trim().length < 2 -> "Nhập tên chủ tài khoản"
                    else -> null
                }
                if (error == null) onSubmit(WithdrawalRequest(a, bankName.trim(), bankAccount, holder.trim()))
            }) { Text("Gửi yêu cầu") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Hủy") } },
    )
}
