package com.tutorhub.android.data.remote

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.tutorhub.android.BuildConfig
import com.tutorhub.android.data.model.User
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

private val Context.dataStore by preferencesDataStore(name = "tutorhub_session")

/**
 * Lưu token JWT, thông tin người dùng và địa chỉ máy chủ vào DataStore.
 * Giá trị hiện tại được giữ trong StateFlow để Interceptor đọc nhanh (không chặn luồng).
 */
class SessionStore(private val context: Context, private val json: Json) {

    private val keyToken = stringPreferencesKey("token")
    private val keyUser = stringPreferencesKey("user")
    private val keyBaseUrl = stringPreferencesKey("base_url")

    private val _token = MutableStateFlow<String?>(null)
    val token: StateFlow<String?> = _token.asStateFlow()

    private val _user = MutableStateFlow<User?>(null)
    val user: StateFlow<User?> = _user.asStateFlow()

    private val _baseUrl = MutableStateFlow(BuildConfig.DEFAULT_API_URL)
    val baseUrl: StateFlow<String> = _baseUrl.asStateFlow()

    /** Đọc dữ liệu đã lưu khi mở app */
    suspend fun load() {
        val prefs = context.dataStore.data.first()
        _token.value = prefs[keyToken]
        _user.value = prefs[keyUser]?.let { runCatching { json.decodeFromString<User>(it) }.getOrNull() }
        _baseUrl.value = prefs[keyBaseUrl] ?: BuildConfig.DEFAULT_API_URL
    }

    suspend fun saveLogin(token: String, user: User) {
        context.dataStore.edit {
            it[keyToken] = token
            it[keyUser] = json.encodeToString(user)
        }
        _token.value = token
        _user.value = user
    }

    suspend fun saveToken(token: String) {
        context.dataStore.edit { it[keyToken] = token }
        _token.value = token
    }

    suspend fun saveUser(user: User) {
        context.dataStore.edit { it[keyUser] = json.encodeToString(user) }
        _user.value = user
    }

    suspend fun saveBaseUrl(url: String) {
        val normalized = normalizeBaseUrl(url)
        context.dataStore.edit { it[keyBaseUrl] = normalized }
        _baseUrl.value = normalized
    }

    suspend fun clear() {
        context.dataStore.edit {
            it.remove(keyToken)
            it.remove(keyUser)
        }
        _token.value = null
        _user.value = null
    }

    companion object {
        /** Chuẩn hóa: thêm http://, thêm /api/ nếu thiếu, luôn kết thúc bằng / */
        fun normalizeBaseUrl(input: String): String {
            var u = input.trim()
            if (u.isEmpty()) return BuildConfig.DEFAULT_API_URL
            if (!u.startsWith("http://") && !u.startsWith("https://")) u = "http://$u"
            u = u.trimEnd('/')
            if (!u.endsWith("/api")) u += "/api"
            return "$u/"
        }
    }
}
