package com.tutorhub.android.data.model

import kotlinx.serialization.Serializable

/** Mọi response của backend đều bọc trong { success, data, message, errorCode } */
@Serializable
data class ApiResponse<T>(
    val success: Boolean = false,
    val data: T? = null,
    val message: String? = null,
    val errorCode: String? = null,
)

/** Kết quả phân trang: { items, page, size, totalElements, totalPages } */
@Serializable
data class PageResult<T>(
    val items: List<T> = emptyList(),
    val page: Int = 1,
    val size: Int = 10,
    val totalElements: Int = 0,
    val totalPages: Int = 1,
)

// ---------------- M1: Tài khoản ----------------

object Role {
    const val STUDENT = "STUDENT"
    const val TUTOR = "TUTOR"
    const val ADMIN = "ADMIN"
}

@Serializable
data class User(
    val id: Long,
    val email: String,
    val fullName: String,
    val phone: String? = null,
    val avatarUrl: String? = null,
    val role: String,
    val status: String? = null,
    val createdAt: String? = null,
)

@Serializable
data class LoginRequest(val email: String, val password: String)

@Serializable
data class AuthResult(val token: String, val user: User)

@Serializable
data class RegisterRequest(
    val email: String,
    val password: String,
    val fullName: String,
    val phone: String? = null,
    val role: String,
)

@Serializable
data class RegisterResult(
    val email: String,
    val message: String? = null,
    /** Vé đọc hộp thư demo (chỉ có khi backend bật DEMO_MODE) */
    val mailboxTicket: String? = null,
)

@Serializable
data class VerifyOtpRequest(val email: String, val code: String)

@Serializable
data class EmailRequest(val email: String)

@Serializable
data class ResetPasswordRequest(val email: String, val code: String, val newPassword: String)

@Serializable
data class MessageResult(val message: String? = null)

@Serializable
data class UpdateProfileRequest(val fullName: String? = null, val phone: String? = null)

@Serializable
data class ChangePasswordRequest(val oldPassword: String, val newPassword: String)

@Serializable
data class ChangePasswordResult(val token: String? = null, val message: String? = null)

@Serializable
data class DevMail(
    val id: Long,
    val to: String? = null,
    val subject: String? = null,
    val body: String? = null,
    val purpose: String? = null,
    val createdAt: String? = null,
)

@Serializable
data class DevMailbox(val scope: String? = null, val email: String? = null, val items: List<DevMail> = emptyList())

// ---------------- M2: Gia sư ----------------

@Serializable
data class Subject(val id: Long, val name: String, val group: String? = null)

@Serializable
data class City(val name: String, val areas: List<String> = emptyList())

@Serializable
data class Meta(
    val subjects: List<Subject> = emptyList(),
    val levels: List<String> = emptyList(),
    val cities: List<City> = emptyList(),
)

@Serializable
data class Certificate(val id: Long, val title: String)

@Serializable
data class Tutor(
    val id: Long,
    val userId: Long,
    val fullName: String,
    val avatarUrl: String? = null,
    val headline: String? = null,
    val subjects: List<Subject> = emptyList(),
    val levels: List<String> = emptyList(),
    val city: String? = null,
    val area: String? = null,
    /** ONLINE | OFFLINE | BOTH */
    val teachingMode: String? = null,
    val hourlyRate: Long = 0,
    val experienceYears: Int = 0,
    val ratingAvg: Double = 0.0,
    val ratingCount: Int = 0,
    val completedLessons: Int = 0,
    val status: String? = null,
    val nextSlotAt: String? = null,
    // Chỉ có ở API chi tiết
    val bio: String? = null,
    val education: String? = null,
    val memberSince: String? = null,
    val certificates: List<Certificate> = emptyList(),
    val ratingDistribution: Map<String, Int> = emptyMap(),
)

@Serializable
data class Slot(val id: Long, val startAt: String, val endAt: String, val price: Long)

@Serializable
data class ReviewStudent(val fullName: String, val avatarUrl: String? = null)

@Serializable
data class Review(
    val id: Long,
    val rating: Int,
    val comment: String? = null,
    val tutorReply: String? = null,
    val repliedAt: String? = null,
    val createdAt: String? = null,
    val student: ReviewStudent? = null,
)

@Serializable
data class CreateReviewRequest(val bookingId: Long, val rating: Int, val comment: String? = null)

// ---------------- M3: Đặt lịch ----------------

object BookingStatus {
    const val PENDING_PAYMENT = "PENDING_PAYMENT"
    const val EXPIRED = "EXPIRED"
    const val CONFIRMED = "CONFIRMED"
    const val CANCELLED = "CANCELLED"
    const val AWAITING_CONFIRMATION = "AWAITING_CONFIRMATION"
    const val COMPLETED = "COMPLETED"
    const val DISPUTED = "DISPUTED"
    const val REFUNDED = "REFUNDED"

    fun label(status: String): String = when (status) {
        PENDING_PAYMENT -> "Chờ thanh toán"
        EXPIRED -> "Hết hạn"
        CONFIRMED -> "Đã xác nhận"
        CANCELLED -> "Đã hủy"
        AWAITING_CONFIRMATION -> "Chờ xác nhận"
        COMPLETED -> "Hoàn tất"
        DISPUTED -> "Đang khiếu nại"
        REFUNDED -> "Đã hoàn tiền"
        else -> status
    }
}

@Serializable
data class BookingPerson(val id: Long, val fullName: String, val avatarUrl: String? = null)

@Serializable
data class BookingTutor(
    val profileId: Long,
    val userId: Long,
    val fullName: String,
    val avatarUrl: String? = null,
    val hourlyRate: Long = 0,
)

/** Backend tính sẵn người dùng hiện tại được làm gì với buổi học này */
@Serializable
data class BookingActions(
    val canPay: Boolean = false,
    val canCancel: Boolean = false,
    val cancelRefundPercent: Int? = null,
    val canMarkTaught: Boolean = false,
    val canConfirm: Boolean = false,
    val canDispute: Boolean = false,
    val canReview: Boolean = false,
    val canChat: Boolean = false,
)

@Serializable
data class Booking(
    val id: Long,
    val code: String,
    val status: String,
    val startAt: String,
    val endAt: String,
    val price: Long,
    val note: String? = null,
    val subject: Subject? = null,
    val holdExpiresAt: String? = null,
    val paidAt: String? = null,
    val tutorMarkedTaughtAt: String? = null,
    val completedAt: String? = null,
    val cancelledAt: String? = null,
    val cancelReason: String? = null,
    val refundAmount: Long = 0,
    val createdAt: String? = null,
    val autoReleaseAt: String? = null,
    val student: BookingPerson? = null,
    val tutor: BookingTutor? = null,
    val actions: BookingActions = BookingActions(),
)

@Serializable
data class CreateBookingRequest(val slotId: Long, val subjectId: Long? = null, val note: String? = null)

@Serializable
data class CancelBookingRequest(val reason: String? = null)

// ---------------- M4: Thanh toán & Ví ----------------

@Serializable
data class CreatePaymentRequest(val provider: String? = null)

@Serializable
data class PaymentInit(
    val paymentId: Long,
    val txnRef: String,
    val provider: String,
    val amount: Long,
    val paymentUrl: String? = null,
    val holdExpiresAt: String? = null,
)

@Serializable
data class MockPaymentInfo(
    val txnRef: String,
    val amount: Long,
    val status: String,
    val bookingId: Long,
    val bookingCode: String? = null,
    val tutorName: String? = null,
    val subject: String? = null,
    val startAt: String? = null,
    val endAt: String? = null,
    val holdExpiresAt: String? = null,
    val serverNow: String? = null,
)

@Serializable
data class MockCompleteRequest(val success: Boolean)

@Serializable
data class MockCompleteResult(val bookingId: Long, val status: String)

@Serializable
data class Wallet(
    val walletId: Long? = null,
    val balance: Long = 0,
    // Học viên
    val totalPaid: Long? = null,
    val heldInEscrow: Long? = null,
    val totalRefunded: Long? = null,
    // Gia sư
    val totalEarned: Long? = null,
    val pendingRelease: Long? = null,
    // Chung
    val pendingWithdrawal: Long? = null,
    val withdrawn: Long? = null,
)

@Serializable
data class WalletTransaction(
    val id: Long,
    val type: String,
    val amount: Long,
    val balanceAfter: Long = 0,
    val bookingId: Long? = null,
    val description: String? = null,
    val createdAt: String? = null,
)

@Serializable
data class WithdrawalRequest(
    val amount: Long,
    val bankName: String,
    val bankAccount: String,
    val accountHolder: String,
)

@Serializable
data class Withdrawal(
    val id: Long,
    val amount: Long,
    val status: String,
    val bankName: String? = null,
    val bankAccount: String? = null,
    val accountHolder: String? = null,
    val note: String? = null,
    val createdAt: String? = null,
)

// ---------------- M5: Nhắn tin & Thông báo ----------------

@Serializable
data class ConversationUser(val id: Long, val fullName: String, val avatarUrl: String? = null, val role: String? = null)

@Serializable
data class Conversation(
    val id: Long,
    val studentId: Long? = null,
    val tutorUserId: Long? = null,
    val other: ConversationUser,
    val lastMessageAt: String? = null,
    val lastMessagePreview: String? = null,
    val unread: Int = 0,
)

@Serializable
data class ChatMessage(
    val id: Long,
    val conversationId: Long,
    val senderId: Long,
    val content: String,
    val createdAt: String,
    val readAt: String? = null,
)

@Serializable
data class StartConversationRequest(val userId: Long)

@Serializable
data class SendMessageRequest(val content: String)

@Serializable
data class AppNotification(
    val id: Long,
    val type: String? = null,
    val title: String,
    val body: String? = null,
    val link: String? = null,
    val readAt: String? = null,
    val createdAt: String? = null,
)

@Serializable
data class NotificationCounts(val notifications: Int = 0, val messages: Int = 0)
