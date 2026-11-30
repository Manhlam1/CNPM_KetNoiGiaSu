package com.tutorhub.android

import android.app.Application
import com.tutorhub.android.data.remote.NetworkModule
import com.tutorhub.android.data.remote.SessionStore
import com.tutorhub.android.data.repository.TutorHubRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/** Application: tạo các đối tượng dùng chung (DI thủ công, không cần Hilt) */
class TutorHubApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}

class AppContainer(app: Application) {
    val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val session = SessionStore(app, NetworkModule.json)
    private val api = NetworkModule.createApi(session) {
        // Token hết hạn hoặc bị thu hồi (đổi mật khẩu ở máy khác) -> đăng xuất
        appScope.launch { session.clear() }
    }
    val repository = TutorHubRepository(api, session)
}
