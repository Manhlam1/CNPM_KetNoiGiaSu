package com.tutorhub.android.util

import java.text.NumberFormat
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Định dạng tiền, ngày giờ theo kiểu Việt Nam */
object Format {
    private val vn = Locale("vi", "VN")
    private val zone: ZoneId = ZoneId.systemDefault()
    private val dateTimeFmt = DateTimeFormatter.ofPattern("HH:mm, EEEE dd/MM/yyyy", vn)
    private val shortFmt = DateTimeFormatter.ofPattern("HH:mm dd/MM", vn)
    private val dateFmt = DateTimeFormatter.ofPattern("dd/MM/yyyy", vn)
    private val timeFmt = DateTimeFormatter.ofPattern("HH:mm", vn)

    fun money(amount: Long?): String = NumberFormat.getInstance(vn).format(amount ?: 0) + "đ"

    private fun parse(iso: String?): Instant? = iso?.let { runCatching { Instant.parse(it) }.getOrNull() }

    fun dateTime(iso: String?): String = parse(iso)?.atZone(zone)?.format(dateTimeFmt)?.replaceFirstChar { it.uppercase() } ?: ""
    fun short(iso: String?): String = parse(iso)?.atZone(zone)?.format(shortFmt) ?: ""
    fun date(iso: String?): String = parse(iso)?.atZone(zone)?.format(dateFmt) ?: ""
    fun time(iso: String?): String = parse(iso)?.atZone(zone)?.format(timeFmt) ?: ""

    /** "19:00 - 21:00, Thứ Hai 01/12/2026" */
    fun range(startIso: String?, endIso: String?): String = "${time(startIso)} - ${time(endIso)}, " +
        (parse(startIso)?.atZone(zone)?.format(DateTimeFormatter.ofPattern("EEEE dd/MM/yyyy", vn))?.replaceFirstChar { it.uppercase() } ?: "")

    fun teachingMode(mode: String?): String = when (mode) {
        "ONLINE" -> "Trực tuyến"
        "OFFLINE" -> "Tại nhà"
        "BOTH" -> "Trực tuyến & tại nhà"
        else -> ""
    }

    fun transactionType(type: String): String = when (type) {
        "PAYMENT_IN" -> "Thanh toán"
        "ESCROW_OUT" -> "Giải ngân"
        "RELEASE_TO_TUTOR" -> "Nhận học phí"
        "COMMISSION" -> "Hoa hồng"
        "REFUND" -> "Hoàn tiền"
        "WITHDRAWAL_HOLD" -> "Rút tiền"
        "WITHDRAWAL_REVERSAL" -> "Hoàn lệnh rút"
        else -> type
    }

    fun withdrawalStatus(status: String): String = when (status) {
        "PENDING" -> "Chờ duyệt"
        "APPROVED" -> "Đã duyệt"
        "REJECTED" -> "Bị từ chối"
        else -> status
    }
}
