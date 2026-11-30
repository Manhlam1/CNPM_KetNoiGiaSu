package com.tutorhub.android.ui.screens.auth

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tutorhub.android.data.model.RegisterRequest
import com.tutorhub.android.data.model.Role
import com.tutorhub.android.data.repository.TutorHubRepository
import kotlinx.coroutines.launch

/** ViewModel dùng chung cho Đăng nhập / Đăng ký / Xác thực OTP / Quên mật khẩu */
class AuthViewModel(private val repo: TutorHubRepository) : ViewModel() {

    var loading by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set
    var info by mutableStateOf<String?>(null)
        private set

    val currentBaseUrl: String get() = repo.session.baseUrl.value

    fun clearMessages() {
        error = null
        info = null
    }

    private fun run(block: suspend () -> Unit) {
        if (loading) return
        loading = true
        error = null
        info = null
        viewModelScope.launch {
            try {
                block()
            } finally {
                loading = false
            }
        }
    }

    fun login(email: String, password: String, onSuccess: () -> Unit) {
        if (email.isBlank() || password.isBlank()) {
            error = "Nhập email và mật khẩu"
            return
        }
        run {
            repo.login(email, password)
                .onSuccess { user ->
                    if (user.role == Role.ADMIN) {
                        repo.logout()
                        error = "Ứng dụng dành cho học viên và gia sư. Quản trị viên vui lòng dùng bản web."
                    } else onSuccess()
                }
                .onFailure { error = it.message }
        }
    }

    fun register(email: String, password: String, fullName: String, phone: String, role: String, onSuccess: (email: String, ticket: String?) -> Unit) {
        val err = when {
            fullName.trim().length < 2 -> "Họ tên từ 2 ký tự"
            !android.util.Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches() -> "Email không hợp lệ"
            password.length < 6 -> "Mật khẩu tối thiểu 6 ký tự"
            phone.isNotBlank() && !Regex("^0\\d{9,10}$").matches(phone.trim()) -> "Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)"
            else -> null
        }
        if (err != null) {
            error = err
            return
        }
        run {
            repo.register(RegisterRequest(email.trim(), password, fullName.trim(), phone.trim().ifBlank { null }, role))
                .onSuccess { onSuccess(it.email, it.mailboxTicket) }
                .onFailure { error = it.message }
        }
    }

    fun verifyOtp(email: String, code: String, onSuccess: () -> Unit) {
        if (!Regex("^\\d{6}$").matches(code)) {
            error = "Mã OTP gồm 6 chữ số"
            return
        }
        run {
            repo.verifyOtp(email, code).onSuccess { onSuccess() }.onFailure { error = it.message }
        }
    }

    var ticket by mutableStateOf<String?>(null)

    fun resendOtp(email: String) = run {
        repo.resendOtp(email)
            .onSuccess {
                info = it.message ?: "Đã gửi lại mã OTP"
                it.mailboxTicket?.let { t -> ticket = t }
            }
            .onFailure { error = it.message }
    }

    /** Chế độ demo: backend không gửi email thật, lấy mã OTP từ hộp thư demo */
    fun fetchDemoOtp(onCode: (String) -> Unit) = run {
        repo.devMails(ticket)
            .onSuccess { box ->
                val code = box.items.firstNotNullOfOrNull { m -> m.body?.let { Regex("\\b\\d{6}\\b").find(it)?.value } }
                if (code != null) {
                    onCode(code)
                    info = "Đã điền mã OTP từ hộp thư demo"
                } else error = "Chưa có thư nào. Thử bấm Gửi lại mã."
            }
            .onFailure { error = it.message }
    }

    fun forgotPassword(email: String, onSent: () -> Unit) = run {
        repo.forgotPassword(email)
            .onSuccess {
                info = it.message ?: "Đã gửi mã đặt lại mật khẩu tới email"
                onSent()
            }
            .onFailure { error = it.message }
    }

    fun resetPassword(email: String, code: String, newPassword: String, onDone: () -> Unit) {
        if (newPassword.length < 6) {
            error = "Mật khẩu tối thiểu 6 ký tự"
            return
        }
        run {
            repo.resetPassword(email, code, newPassword).onSuccess { onDone() }.onFailure { error = it.message }
        }
    }

    fun saveServerUrl(url: String) {
        viewModelScope.launch {
            repo.session.saveBaseUrl(url)
            info = "Đã lưu máy chủ: ${repo.session.baseUrl.value}"
        }
    }
}
