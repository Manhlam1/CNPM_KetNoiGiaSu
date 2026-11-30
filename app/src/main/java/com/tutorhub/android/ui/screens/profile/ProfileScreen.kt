package com.tutorhub.android.ui.screens.profile

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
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
import com.tutorhub.android.data.model.User
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.components.Avatar
import com.tutorhub.android.ui.components.Pill
import com.tutorhub.android.ui.components.SectionTitle
import com.tutorhub.android.ui.screens.auth.PasswordField
import kotlinx.coroutines.launch

class ProfileViewModel(private val repo: TutorHubRepository) : ViewModel() {
    val user = repo.session.user
    val serverUrl: String get() = repo.session.baseUrl.value
    var busy by mutableStateOf(false)
        private set
    var message by mutableStateOf<String?>(null)

    init {
        viewModelScope.launch { repo.refreshMe() }
    }

    fun save(fullName: String, phone: String) {
        if (busy) return
        busy = true
        viewModelScope.launch {
            repo.updateProfile(fullName.trim(), phone.trim()).onSuccess { message = "Đã lưu thông tin" }.onFailure { message = it.message }
            busy = false
        }
    }

    fun changePassword(old: String, new: String, onDone: () -> Unit) {
        if (new.length < 6) {
            message = "Mật khẩu mới tối thiểu 6 ký tự"
            return
        }
        busy = true
        viewModelScope.launch {
            repo.changePassword(old, new).onSuccess { message = "Đã đổi mật khẩu"; onDone() }.onFailure { message = it.message }
            busy = false
        }
    }

    fun logout() {
        viewModelScope.launch { repo.logout() }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}

@Composable
fun ProfileScreen(vm: ProfileViewModel) {
    val user by vm.user.collectAsState()
    val u: User = user ?: return
    var fullName by remember(u.id) { mutableStateOf(u.fullName) }
    var phone by remember(u.id) { mutableStateOf(u.phone ?: "") }
    var oldPass by remember { mutableStateOf("") }
    var newPass by remember { mutableStateOf("") }
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(vm.message) { vm.message?.let { snackbar.showSnackbar(it); vm.message = null } }

    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Avatar(u.fullName, vm.avatar(u.avatarUrl), 64.dp)
                Spacer(Modifier.width(16.dp))
                Column {
                    Text(u.fullName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Text(u.email, color = MaterialTheme.colorScheme.outline)
                    Spacer(Modifier.height(4.dp))
                    Pill(if (u.role == Role.TUTOR) "Gia sư" else "Học viên")
                }
            }

            SectionTitle("Thông tin cá nhân")
            OutlinedTextField(fullName, { fullName = it }, label = { Text("Họ và tên") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(
                phone, { phone = it }, label = { Text("Số điện thoại") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone), modifier = Modifier.fillMaxWidth(),
            )
            Button(onClick = { vm.save(fullName, phone) }, enabled = !vm.busy) { Text("Lưu thay đổi") }

            SectionTitle("Đổi mật khẩu")
            PasswordField(oldPass, { oldPass = it }, "Mật khẩu hiện tại")
            PasswordField(newPass, { newPass = it }, "Mật khẩu mới")
            Button(onClick = { vm.changePassword(oldPass, newPass) { oldPass = ""; newPass = "" } }, enabled = !vm.busy && oldPass.isNotEmpty()) {
                Text("Đổi mật khẩu")
            }

            if (u.role == Role.TUTOR) {
                Text(
                    "Quản lý hồ sơ gia sư, chứng chỉ và lịch trống trên bản web TutorHub.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                )
            }
            Text("Máy chủ: ${vm.serverUrl}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)

            Spacer(Modifier.height(8.dp))
            OutlinedButton(onClick = vm::logout, modifier = Modifier.fillMaxWidth()) {
                Icon(Icons.AutoMirrored.Filled.Logout, null)
                Spacer(Modifier.width(8.dp))
                Text("Đăng xuất")
            }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
    }
}
