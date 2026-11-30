package com.tutorhub.android.data.repository

import com.tutorhub.android.data.model.*
import com.tutorhub.android.data.remote.NetworkModule
import com.tutorhub.android.data.remote.SessionStore
import com.tutorhub.android.data.remote.TutorHubApi
import kotlinx.serialization.json.JsonElement
import retrofit2.HttpException
import java.io.IOException

/** Lỗi đã được dịch sang câu tiếng Việt để hiển thị */
class AppException(message: String, val code: String? = null) : Exception(message)

/**
 * Repository: lớp duy nhất ViewModel gọi tới. Bọc mọi API vào Result<T>
 * và đổi lỗi mạng/lỗi backend thành thông báo dễ hiểu.
 */
class TutorHubRepository(
    private val api: TutorHubApi,
    val session: SessionStore,
) {

    private suspend fun <T> call(block: suspend TutorHubApi.() -> ApiResponse<T>): Result<T> = try {
        val res = api.block()
        if (res.success) {
            @Suppress("UNCHECKED_CAST")
            Result.success(res.data as T)
        } else Result.failure(AppException(res.message ?: "Có lỗi xảy ra", res.errorCode))
    } catch (e: HttpException) {
        val body = e.response()?.errorBody()?.string()
        val parsed = body?.let {
            runCatching { NetworkModule.json.decodeFromString(ApiResponse.serializer(JsonElement.serializer()), it) }.getOrNull()
        }
        val msg = parsed?.message ?: when (e.code()) {
            401 -> "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại"
            403 -> "Bạn không có quyền thực hiện thao tác này"
            404 -> "Không tìm thấy dữ liệu"
            429 -> "Bạn thao tác quá nhanh, thử lại sau ít phút"
            else -> "Lỗi máy chủ (${e.code()})"
        }
        Result.failure(AppException(msg, parsed?.errorCode))
    } catch (e: IOException) {
        Result.failure(AppException("Không kết nối được máy chủ ${session.baseUrl.value}. Kiểm tra backend đã chạy và địa chỉ máy chủ."))
    } catch (e: Exception) {
        Result.failure(AppException(e.message ?: "Có lỗi xảy ra"))
    }

    /** Đổi đường dẫn tương đối (/uploads/...) thành URL đầy đủ để tải ảnh */
    fun resolveMediaUrl(path: String?): String? {
        if (path.isNullOrBlank()) return null
        if (path.startsWith("http")) return path
        val origin = session.baseUrl.value.trimEnd('/').removeSuffix("/api")
        return origin + (if (path.startsWith("/")) path else "/$path")
    }

    // ---------- Xác thực ----------
    suspend fun login(email: String, password: String): Result<User> =
        call { login(LoginRequest(email.trim(), password)) }.onSuccess { session.saveLogin(it.token, it.user) }.map { it.user }

    suspend fun register(req: RegisterRequest) = call { register(req) }

    suspend fun verifyOtp(email: String, code: String): Result<User> =
        call { verifyOtp(VerifyOtpRequest(email, code)) }.onSuccess { session.saveLogin(it.token, it.user) }.map { it.user }

    suspend fun resendOtp(email: String) = call { resendOtp(EmailRequest(email)) }
    suspend fun forgotPassword(email: String) = call { forgotPassword(EmailRequest(email.trim())) }
    suspend fun resetPassword(email: String, code: String, newPassword: String) =
        call { resetPassword(ResetPasswordRequest(email.trim(), code, newPassword)) }

    suspend fun devMails(ticket: String?) = call { devMails(ticket) }

    suspend fun refreshMe(): Result<User> = call { me() }.onSuccess { session.saveUser(it) }

    suspend fun updateProfile(fullName: String, phone: String?): Result<User> =
        call { updateProfile(UpdateProfileRequest(fullName, phone?.ifBlank { null })) }.onSuccess { session.saveUser(it) }

    suspend fun changePassword(old: String, new: String) =
        call { changePassword(ChangePasswordRequest(old, new)) }.onSuccess { r -> r.token?.let { session.saveToken(it) } }

    suspend fun logout() = session.clear()

    // ---------- Gia sư ----------
    private var metaCache: Meta? = null
    suspend fun meta(): Result<Meta> = metaCache?.let { Result.success(it) } ?: call { meta() }.onSuccess { metaCache = it }

    suspend fun searchTutors(filter: TutorFilter, page: Int): Result<PageResult<Tutor>> {
        val p = buildMap {
            put("page", page.toString())
            put("size", "10")
            filter.q.takeIf { it.isNotBlank() }?.let { put("q", it.trim()) }
            filter.subjectId?.let { put("subjectId", it.toString()) }
            filter.city?.let { put("city", it) }
            filter.level?.let { put("level", it) }
            filter.mode?.let { put("mode", it) }
            filter.maxPrice?.let { put("maxPrice", it.toString()) }
            put("sort", filter.sort)
        }
        return call { searchTutors(p) }
    }

    suspend fun tutorDetail(id: Long) = call { tutorDetail(id) }
    suspend fun tutorSlots(id: Long) = call { tutorSlots(id) }
    suspend fun tutorReviews(id: Long, page: Int = 1) = call { tutorReviews(id, page, 10) }
    suspend fun createReview(bookingId: Long, rating: Int, comment: String?) =
        call { createReview(CreateReviewRequest(bookingId, rating, comment?.ifBlank { null })) }

    // ---------- Đặt lịch ----------
    suspend fun createBooking(slotId: Long, subjectId: Long?, note: String?) =
        call { createBooking(CreateBookingRequest(slotId, subjectId, note?.ifBlank { null })) }

    suspend fun myBookings(scope: String?) = call { myBookings(scope, 1, 50) }
    suspend fun bookingDetail(id: Long) = call { bookingDetail(id) }
    suspend fun cancelBooking(id: Long, reason: String?) = call { cancelBooking(id, CancelBookingRequest(reason?.ifBlank { null })) }
    suspend fun markTaught(id: Long) = call { markTaught(id) }
    suspend fun confirmBooking(id: Long) = call { confirmBooking(id) }

    // ---------- Thanh toán & ví ----------
    suspend fun createPayment(bookingId: Long) = call { createPayment(bookingId, CreatePaymentRequest("MOCK")) }
    suspend fun mockPaymentInfo(txnRef: String) = call { mockPaymentInfo(txnRef) }
    suspend fun mockPaymentComplete(txnRef: String, success: Boolean) = call { mockPaymentComplete(txnRef, MockCompleteRequest(success)) }
    suspend fun wallet() = call { myWallet() }
    suspend fun transactions() = call { myTransactions(1, 50) }
    suspend fun withdrawals() = call { myWithdrawals(1, 20) }
    suspend fun requestWithdrawal(req: WithdrawalRequest) = call { requestWithdrawal(req) }

    // ---------- Nhắn tin & thông báo ----------
    suspend fun conversations() = call { conversations() }
    suspend fun startConversation(userId: Long) = call { startConversation(StartConversationRequest(userId)) }
    suspend fun conversation(id: Long) = call { conversation(id) }
    suspend fun messages(id: Long) = call { messages(id, null, 100) }
    suspend fun sendMessage(id: Long, content: String) = call { sendMessage(id, SendMessageRequest(content)) }
    suspend fun markConversationRead(id: Long) = call { markConversationRead(id) }
    suspend fun notifications() = call { notifications(1, 50) }
    suspend fun notificationCounts() = call { notificationCounts() }
    suspend fun readAllNotifications() = call { readAllNotifications() }
    suspend fun readNotification(id: Long) = call { readNotification(id) }
}

/** Bộ lọc tìm gia sư */
data class TutorFilter(
    val q: String = "",
    val subjectId: Long? = null,
    val city: String? = null,
    val level: String? = null,
    val mode: String? = null,
    val maxPrice: Long? = null,
    /** rating | price_asc | price_desc | newest */
    val sort: String = "rating",
)
