package com.tutorhub.android.data.remote

import retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import java.util.concurrent.TimeUnit

object NetworkModule {

    val json = Json {
        ignoreUnknownKeys = true   // backend trả thêm trường nào cũng không lỗi
        explicitNulls = false
        coerceInputValues = true
        isLenient = true
    }

    /** Placeholder: host thật được thay ở [baseUrlInterceptor] theo cài đặt người dùng */
    private const val PLACEHOLDER_BASE = "http://localhost/api/"

    fun createApi(session: SessionStore, onUnauthorized: () -> Unit): TutorHubApi {
        val logging = HttpLoggingInterceptor().apply { level = HttpLoggingInterceptor.Level.BASIC }

        val client = OkHttpClient.Builder()
            .addInterceptor(baseUrlInterceptor(session))
            .addInterceptor(authInterceptor(session, onUnauthorized))
            .addInterceptor(logging)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .build()

        return Retrofit.Builder()
            .baseUrl(PLACEHOLDER_BASE)
            .client(client)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(TutorHubApi::class.java)
    }

    /** Đổi scheme/host/port/đường dẫn gốc sang địa chỉ máy chủ người dùng đã chọn */
    private fun baseUrlInterceptor(session: SessionStore) = Interceptor { chain ->
        val req = chain.request()
        val target = session.baseUrl.value.toHttpUrlOrNull() ?: return@Interceptor chain.proceed(req)
        // Đường dẫn sau /api/ của request gốc
        val relative = req.url.encodedPath.removePrefix("/api/")
        val newUrl = req.url.newBuilder()
            .scheme(target.scheme)
            .host(target.host)
            .port(target.port)
            .encodedPath(target.encodedPath.trimEnd('/') + "/" + relative)
            .build()
        chain.proceed(req.newBuilder().url(newUrl).build())
    }

    /** Gắn header Authorization: Bearer <token>; gặp 401 thì đăng xuất */
    private fun authInterceptor(session: SessionStore, onUnauthorized: () -> Unit) = Interceptor { chain ->
        val token = session.token.value
        val req = if (token != null) {
            chain.request().newBuilder().header("Authorization", "Bearer $token").build()
        } else chain.request()
        val res = chain.proceed(req)
        if (res.code == 401 && token != null) onUnauthorized()
        res
    }
}
