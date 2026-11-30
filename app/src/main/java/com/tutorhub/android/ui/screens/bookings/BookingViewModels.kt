package com.tutorhub.android.ui.screens.bookings

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tutorhub.android.data.model.Booking
import com.tutorhub.android.data.model.MockPaymentInfo
import com.tutorhub.android.data.model.Role
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.UiState
import com.tutorhub.android.ui.toUiState
import kotlinx.coroutines.launch

/** Danh sách buổi học của tôi, chia 3 tab giống bản web */
class BookingListViewModel(private val repo: TutorHubRepository) : ViewModel() {
    val tabs = listOf("upcoming" to "Sắp tới", "action" to "Cần xử lý", "past" to "Đã qua")
    var tab by mutableStateOf(0)
        private set
    var state by mutableStateOf<UiState<List<Booking>>>(UiState.Loading)
        private set

    val isTutor: Boolean get() = repo.session.user.value?.role == Role.TUTOR

    fun selectTab(i: Int) {
        tab = i
        load()
    }

    fun load() {
        state = UiState.Loading
        viewModelScope.launch { state = repo.myBookings(tabs[tab].first).map { it.items }.toUiState() }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}

/** Chi tiết buổi học + các thao tác: thanh toán, hủy, báo đã dạy, xác nhận, đánh giá */
class BookingDetailViewModel(private val repo: TutorHubRepository, private val bookingId: Long) : ViewModel() {
    var state by mutableStateOf<UiState<Booking>>(UiState.Loading)
        private set
    var busy by mutableStateOf(false)
        private set
    var message by mutableStateOf<String?>(null)

    val isTutor: Boolean get() = repo.session.user.value?.role == Role.TUTOR

    fun load() {
        viewModelScope.launch { state = repo.bookingDetail(bookingId).toUiState() }
    }

    private fun action(successMsg: String, block: suspend () -> Result<*>) {
        if (busy) return
        busy = true
        viewModelScope.launch {
            block().onSuccess { message = successMsg }.onFailure { message = it.message }
            state = repo.bookingDetail(bookingId).toUiState()
            busy = false
        }
    }

    fun cancel(reason: String) = action("Đã hủy buổi học") { repo.cancelBooking(bookingId, reason) }
    fun markTaught() = action("Đã báo dạy xong, chờ học viên xác nhận") { repo.markTaught(bookingId) }
    fun confirm() = action("Đã xác nhận hoàn tất. Học phí được chuyển cho gia sư.") { repo.confirmBooking(bookingId) }
    fun review(rating: Int, comment: String) = action("Cảm ơn bạn đã đánh giá!") { repo.createReview(bookingId, rating, comment) }

    fun startChat(userId: Long, onOpen: (Long) -> Unit) {
        if (busy) return
        busy = true
        viewModelScope.launch {
            repo.startConversation(userId).onSuccess { onOpen(it.id) }.onFailure { message = it.message }
            busy = false
        }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}

/**
 * Thanh toán: tạo giao dịch MOCK cho buổi học rồi mô phỏng cổng thanh toán.
 * (Backend hỗ trợ VNPay sandbox, nhưng VNPay cần mở trình duyệt nên app dùng cổng giả lập.)
 */
class PaymentViewModel(private val repo: TutorHubRepository, private val bookingId: Long) : ViewModel() {
    var state by mutableStateOf<UiState<MockPaymentInfo>>(UiState.Loading)
        private set
    var busy by mutableStateOf(false)
        private set
    /** null = chưa trả; true = thành công; false = thất bại */
    var result by mutableStateOf<Boolean?>(null)
        private set
    var error by mutableStateOf<String?>(null)

    init {
        start()
    }

    fun start() {
        state = UiState.Loading
        viewModelScope.launch {
            val init = repo.createPayment(bookingId)
            state = init.fold(
                onSuccess = { repo.mockPaymentInfo(it.txnRef).toUiState() },
                onFailure = { UiState.Error(it.message ?: "Không tạo được giao dịch") },
            )
        }
    }

    fun resetResult() {
        result = null
        error = null
    }

    fun complete(success: Boolean) {
        val info = (state as? UiState.Success)?.data ?: return
        if (busy) return
        busy = true
        viewModelScope.launch {
            repo.mockPaymentComplete(info.txnRef, success)
                .onSuccess { result = it.status == "SUCCESS" }
                .onFailure { error = it.message }
            busy = false
        }
    }
}
