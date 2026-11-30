package com.tutorhub.android.ui.screens.auth

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tutorhub.android.data.model.Role

@Composable
private fun Messages(vm: AuthViewModel) {
    vm.error?.let {
        Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(vertical = 4.dp))
    }
    vm.info?.let {
        Text(it, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(vertical = 4.dp))
    }
}

@Composable
fun PasswordField(value: String, onChange: (String) -> Unit, label: String = "Mật khẩu") {
    var visible by remember { mutableStateOf(false) }
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
        trailingIcon = {
            IconButton(onClick = { visible = !visible }) {
                Icon(if (visible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility, contentDescription = "Hiện mật khẩu")
            }
        },
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
fun LoginScreen(vm: AuthViewModel, onLoggedIn: () -> Unit, onRegister: () -> Unit, onForgot: () -> Unit) {
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var showServer by remember { mutableStateOf(false) }

    Scaffold { padding ->
        Column(
            Modifier
                .padding(padding)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                IconButton(onClick = { showServer = true }) { Icon(Icons.Outlined.Settings, contentDescription = "Cài đặt máy chủ") }
            }
            Icon(Icons.Filled.School, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(72.dp))
            Text("TutorHub", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            Text("Kết nối học viên với gia sư", color = MaterialTheme.colorScheme.outline)
            Spacer(Modifier.height(32.dp))

            OutlinedTextField(
                value = email, onValueChange = { email = it }, label = { Text("Email") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(12.dp))
            PasswordField(password, { password = it })
            Messages(vm)
            Spacer(Modifier.height(16.dp))
            Button(onClick = { vm.login(email, password, onLoggedIn) }, enabled = !vm.loading, modifier = Modifier.fillMaxWidth().height(48.dp)) {
                if (vm.loading) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp) else Text("Đăng nhập")
            }
            TextButton(onClick = onForgot) { Text("Quên mật khẩu?") }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Chưa có tài khoản?")
                TextButton(onClick = onRegister) { Text("Đăng ký") }
            }

            Spacer(Modifier.height(16.dp))
            Text("Tài khoản demo (mật khẩu 123456)", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.outline)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AssistChip(onClick = { email = "hocvien@tutorhub.vn"; password = "123456" }, label = { Text("Học viên") })
                AssistChip(onClick = { email = "giasu@tutorhub.vn"; password = "123456" }, label = { Text("Gia sư") })
            }
        }
    }

    if (showServer) {
        var url by remember { mutableStateOf(vm.currentBaseUrl) }
        AlertDialog(
            onDismissRequest = { showServer = false },
            title = { Text("Địa chỉ máy chủ") },
            text = {
                Column {
                    Text(
                        "Emulator: http://10.0.2.2:9090/api/\nĐiện thoại thật: http://<IP máy tính>:9090/api/ (cùng mạng Wi-Fi)",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(value = url, onValueChange = { url = it }, singleLine = true, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = { TextButton(onClick = { vm.saveServerUrl(url); showServer = false }) { Text("Lưu") } },
            dismissButton = { TextButton(onClick = { showServer = false }) { Text("Hủy") } },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RegisterScreen(vm: AuthViewModel, onBack: () -> Unit, onRegistered: (email: String, ticket: String?) -> Unit) {
    var fullName by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var phone by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var role by rememberSaveable { mutableStateOf(Role.STUDENT) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Tạo tài khoản") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
    ) { padding ->
        Column(
            Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Bạn là", style = MaterialTheme.typography.labelLarge)
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                SegmentedButton(
                    selected = role == Role.STUDENT, onClick = { role = Role.STUDENT },
                    shape = SegmentedButtonDefaults.itemShape(0, 2),
                ) { Text("Học viên") }
                SegmentedButton(
                    selected = role == Role.TUTOR, onClick = { role = Role.TUTOR },
                    shape = SegmentedButtonDefaults.itemShape(1, 2),
                ) { Text("Gia sư") }
            }
            OutlinedTextField(fullName, { fullName = it }, label = { Text("Họ và tên") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(
                email, { email = it }, label = { Text("Email") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                phone, { phone = it }, label = { Text("Số điện thoại (không bắt buộc)") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone), modifier = Modifier.fillMaxWidth(),
            )
            PasswordField(password, { password = it })
            if (role == Role.TUTOR) {
                Text(
                    "Gia sư cần hoàn thiện hồ sơ và chứng chỉ trên bản web để được duyệt trước khi nhận học viên.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                )
            }
            Messages(vm)
            Button(
                onClick = { vm.register(email, password, fullName, phone, role, onRegistered) },
                enabled = !vm.loading, modifier = Modifier.fillMaxWidth().height(48.dp),
            ) {
                if (vm.loading) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp) else Text("Đăng ký")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VerifyOtpScreen(vm: AuthViewModel, email: String, ticket: String?, onBack: () -> Unit, onVerified: () -> Unit) {
    var code by rememberSaveable { mutableStateOf("") }
    LaunchedEffect(ticket) { if (ticket != null) vm.ticket = ticket }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Xác thực email") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Nhập mã 6 số đã gửi tới $email")
            OutlinedTextField(
                value = code, onValueChange = { if (it.length <= 6) code = it.filter(Char::isDigit) },
                label = { Text("Mã OTP") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                modifier = Modifier.fillMaxWidth(),
            )
            Messages(vm)
            Button(onClick = { vm.verifyOtp(email, code, onVerified) }, enabled = !vm.loading, modifier = Modifier.fillMaxWidth().height(48.dp)) {
                Text("Xác thực")
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { vm.resendOtp(email) }, enabled = !vm.loading) { Text("Gửi lại mã") }
                if (vm.ticket != null) {
                    OutlinedButton(onClick = { vm.fetchDemoOtp { code = it } }, enabled = !vm.loading) { Text("Lấy mã (demo)") }
                }
            }
            if (vm.ticket != null) {
                Text(
                    "Backend đang chạy chế độ demo nên không gửi email thật. Bấm \"Lấy mã (demo)\" để đọc mã từ hộp thư demo.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline, textAlign = TextAlign.Start,
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ForgotPasswordScreen(vm: AuthViewModel, onBack: () -> Unit) {
    var email by rememberSaveable { mutableStateOf("") }
    var code by rememberSaveable { mutableStateOf("") }
    var newPassword by rememberSaveable { mutableStateOf("") }
    var sent by rememberSaveable { mutableStateOf(false) }
    var done by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Quên mật khẩu") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Quay lại") } },
            )
        },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (done) {
                Text("Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.")
                Button(onClick = onBack, modifier = Modifier.fillMaxWidth()) { Text("Về đăng nhập") }
                return@Column
            }
            OutlinedTextField(
                email, { email = it }, label = { Text("Email") }, singleLine = true, enabled = !sent,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), modifier = Modifier.fillMaxWidth(),
            )
            if (!sent) {
                Messages(vm)
                Button(onClick = { vm.forgotPassword(email) { sent = true } }, enabled = !vm.loading, modifier = Modifier.fillMaxWidth()) {
                    Text("Gửi mã đặt lại")
                }
            } else {
                OutlinedTextField(
                    code, { if (it.length <= 6) code = it.filter(Char::isDigit) }, label = { Text("Mã 6 số") }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), modifier = Modifier.fillMaxWidth(),
                )
                PasswordField(newPassword, { newPassword = it }, "Mật khẩu mới")
                Messages(vm)
                Button(onClick = { vm.resetPassword(email, code, newPassword) { done = true } }, enabled = !vm.loading, modifier = Modifier.fillMaxWidth()) {
                    Text("Đặt lại mật khẩu")
                }
            }
        }
    }
}
