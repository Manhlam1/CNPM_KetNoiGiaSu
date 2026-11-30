package com.tutorhub.android.data.remote

import com.tutorhub.android.data.model.*
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.http.QueryMap

/**
 * Các API REST của backend TutorHub (NestJS, tiền tố /api).
 * Xem đầy đủ ở Swagger: http://localhost:9090/api/docs
 */
interface TutorHubApi {

    // ---------- M1: Xác thực & hồ sơ ----------
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): ApiResponse<AuthResult>

    @POST("auth/register")
    suspend fun register(@Body body: RegisterRequest): ApiResponse<RegisterResult>

    @POST("auth/verify-otp")
    suspend fun verifyOtp(@Body body: VerifyOtpRequest): ApiResponse<AuthResult>

    @POST("auth/resend-otp")
    suspend fun resendOtp(@Body body: EmailRequest): ApiResponse<RegisterResult>

    @POST("auth/forgot-password")
    suspend fun forgotPassword(@Body body: EmailRequest): ApiResponse<MessageResult>

    @POST("auth/reset-password")
    suspend fun resetPassword(@Body body: ResetPasswordRequest): ApiResponse<MessageResult>

    @GET("me")
    suspend fun me(): ApiResponse<User>

    @PUT("me")
    suspend fun updateProfile(@Body body: UpdateProfileRequest): ApiResponse<User>

    @PUT("me/password")
    suspend fun changePassword(@Body body: ChangePasswordRequest): ApiResponse<ChangePasswordResult>

    /** Hộp thư demo: xem mã OTP khi backend chạy DEMO_MODE=true */
    @GET("dev/mails")
    suspend fun devMails(@Query("ticket") ticket: String?): ApiResponse<DevMailbox>

    // ---------- M2: Gia sư ----------
    @GET("meta")
    suspend fun meta(): ApiResponse<Meta>

    /** Tham số: subjectId, level, city, area, mode, minPrice, maxPrice, minRating, q, sort, page, size */
    @GET("tutors")
    suspend fun searchTutors(@QueryMap params: Map<String, String>): ApiResponse<PageResult<Tutor>>

    @GET("tutors/{id}")
    suspend fun tutorDetail(@Path("id") id: Long): ApiResponse<Tutor>

    @GET("tutors/{id}/slots")
    suspend fun tutorSlots(@Path("id") id: Long): ApiResponse<List<Slot>>

    @GET("tutors/{id}/reviews")
    suspend fun tutorReviews(
        @Path("id") id: Long,
        @Query("page") page: Int = 1,
        @Query("size") size: Int = 10,
    ): ApiResponse<PageResult<Review>>

    @POST("reviews")
    suspend fun createReview(@Body body: CreateReviewRequest): ApiResponse<Review>

    // ---------- M3: Đặt lịch ----------
    @POST("bookings")
    suspend fun createBooking(@Body body: CreateBookingRequest): ApiResponse<Booking>

    /** scope = upcoming | action | past */
    @GET("bookings/me")
    suspend fun myBookings(
        @Query("scope") scope: String?,
        @Query("page") page: Int = 1,
        @Query("size") size: Int = 20,
    ): ApiResponse<PageResult<Booking>>

    @GET("bookings/{id}")
    suspend fun bookingDetail(@Path("id") id: Long): ApiResponse<Booking>

    @POST("bookings/{id}/cancel")
    suspend fun cancelBooking(@Path("id") id: Long, @Body body: CancelBookingRequest): ApiResponse<Booking>

    @POST("bookings/{id}/mark-taught")
    suspend fun markTaught(@Path("id") id: Long): ApiResponse<Booking>

    @POST("bookings/{id}/confirm")
    suspend fun confirmBooking(@Path("id") id: Long): ApiResponse<Booking>

    // ---------- M4: Thanh toán & ví ----------
    @POST("payments/bookings/{bookingId}")
    suspend fun createPayment(@Path("bookingId") bookingId: Long, @Body body: CreatePaymentRequest): ApiResponse<PaymentInit>

    @GET("payments/mock/{txnRef}")
    suspend fun mockPaymentInfo(@Path("txnRef") txnRef: String): ApiResponse<MockPaymentInfo>

    @POST("payments/mock/{txnRef}/complete")
    suspend fun mockPaymentComplete(@Path("txnRef") txnRef: String, @Body body: MockCompleteRequest): ApiResponse<MockCompleteResult>

    @GET("wallets/me")
    suspend fun myWallet(): ApiResponse<Wallet>

    @GET("wallets/me/transactions")
    suspend fun myTransactions(@Query("page") page: Int = 1, @Query("size") size: Int = 30): ApiResponse<PageResult<WalletTransaction>>

    @POST("withdrawals")
    suspend fun requestWithdrawal(@Body body: WithdrawalRequest): ApiResponse<Withdrawal>

    @GET("withdrawals/me")
    suspend fun myWithdrawals(@Query("page") page: Int = 1, @Query("size") size: Int = 20): ApiResponse<PageResult<Withdrawal>>

    // ---------- M5: Nhắn tin & thông báo ----------
    @GET("conversations")
    suspend fun conversations(): ApiResponse<List<Conversation>>

    @POST("conversations")
    suspend fun startConversation(@Body body: StartConversationRequest): ApiResponse<Conversation>

    @GET("conversations/{id}")
    suspend fun conversation(@Path("id") id: Long): ApiResponse<Conversation>

    @GET("conversations/{id}/messages")
    suspend fun messages(
        @Path("id") id: Long,
        @Query("beforeId") beforeId: Long? = null,
        @Query("limit") limit: Int = 50,
    ): ApiResponse<List<ChatMessage>>

    @POST("conversations/{id}/messages")
    suspend fun sendMessage(@Path("id") id: Long, @Body body: SendMessageRequest): ApiResponse<ChatMessage>

    @POST("conversations/{id}/read")
    suspend fun markConversationRead(@Path("id") id: Long): ApiResponse<kotlinx.serialization.json.JsonElement>

    @GET("notifications")
    suspend fun notifications(@Query("page") page: Int = 1, @Query("size") size: Int = 30): ApiResponse<PageResult<AppNotification>>

    @GET("notifications/counts")
    suspend fun notificationCounts(): ApiResponse<NotificationCounts>

    @POST("notifications/read-all")
    suspend fun readAllNotifications(): ApiResponse<kotlinx.serialization.json.JsonElement>

    @POST("notifications/{id}/read")
    suspend fun readNotification(@Path("id") id: Long): ApiResponse<kotlinx.serialization.json.JsonElement>
}
