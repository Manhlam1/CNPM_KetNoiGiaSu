package com.tutorhub.android.ui.navigation

import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.screens.auth.AuthViewModel
import com.tutorhub.android.ui.screens.auth.ForgotPasswordScreen
import com.tutorhub.android.ui.screens.auth.LoginScreen
import com.tutorhub.android.ui.screens.auth.RegisterScreen
import com.tutorhub.android.ui.screens.auth.VerifyOtpScreen
import com.tutorhub.android.ui.screens.bookings.BookingDetailScreen
import com.tutorhub.android.ui.screens.bookings.BookingDetailViewModel
import com.tutorhub.android.ui.screens.bookings.PaymentScreen
import com.tutorhub.android.ui.screens.bookings.PaymentViewModel
import com.tutorhub.android.ui.screens.chat.ChatScreen
import com.tutorhub.android.ui.screens.chat.ChatViewModel
import com.tutorhub.android.ui.screens.notifications.NotificationsScreen
import com.tutorhub.android.ui.screens.notifications.NotificationsViewModel
import com.tutorhub.android.ui.screens.tutors.TutorDetailScreen
import com.tutorhub.android.ui.screens.tutors.TutorDetailViewModel

/** Tên các màn hình (route) */
object Routes {
    const val LOGIN = "login"
    const val REGISTER = "register"
    const val VERIFY = "verify?email={email}&ticket={ticket}"
    const val FORGOT = "forgot"
    const val MAIN = "main"
    const val TUTOR = "tutor/{id}"
    const val BOOKING = "booking/{id}"
    const val PAYMENT = "payment/{id}"
    const val CHAT = "chat/{id}"
    const val NOTIFICATIONS = "notifications"

    fun verify(email: String, ticket: String?) = "verify?email=${Uri.encode(email)}&ticket=${Uri.encode(ticket ?: "")}"
    fun tutor(id: Long) = "tutor/$id"
    fun booking(id: Long) = "booking/$id"
    fun payment(id: Long) = "payment/$id"
    fun chat(id: Long) = "chat/$id"
}

private fun NavHostController.goToMainClearingAuth() = navigate(Routes.MAIN) {
    popUpTo(0) { inclusive = true }
}

@Composable
fun TutorHubNavHost(repo: TutorHubRepository) {
    val nav = rememberNavController()
    val token by repo.session.token.collectAsState()

    // Token bị xóa (đăng xuất / hết hạn) -> quay về màn đăng nhập
    LaunchedEffect(token) {
        if (token == null && nav.currentDestination?.route !in listOf(null, Routes.LOGIN, Routes.REGISTER, Routes.VERIFY, Routes.FORGOT)) {
            nav.navigate(Routes.LOGIN) { popUpTo(0) { inclusive = true } }
        }
    }

    val idArg = listOf(navArgument("id") { type = NavType.LongType })

    NavHost(navController = nav, startDestination = if (token != null) Routes.MAIN else Routes.LOGIN) {

        composable(Routes.LOGIN) {
            val vm: AuthViewModel = viewModel { AuthViewModel(repo) }
            LoginScreen(
                vm = vm,
                onLoggedIn = { nav.goToMainClearingAuth() },
                onRegister = { vm.clearMessages(); nav.navigate(Routes.REGISTER) },
                onForgot = { vm.clearMessages(); nav.navigate(Routes.FORGOT) },
            )
        }
        composable(Routes.REGISTER) {
            val vm: AuthViewModel = viewModel { AuthViewModel(repo) }
            RegisterScreen(vm, onBack = { nav.popBackStack() }) { email, ticket -> nav.navigate(Routes.verify(email, ticket)) }
        }
        composable(
            Routes.VERIFY,
            arguments = listOf(
                navArgument("email") { type = NavType.StringType; defaultValue = "" },
                navArgument("ticket") { type = NavType.StringType; defaultValue = "" },
            ),
        ) { entry ->
            val vm: AuthViewModel = viewModel { AuthViewModel(repo) }
            val email = entry.arguments?.getString("email").orEmpty()
            val ticket = entry.arguments?.getString("ticket")?.ifBlank { null }
            VerifyOtpScreen(vm, email, ticket, onBack = { nav.popBackStack() }, onVerified = { nav.goToMainClearingAuth() })
        }
        composable(Routes.FORGOT) {
            val vm: AuthViewModel = viewModel { AuthViewModel(repo) }
            ForgotPasswordScreen(vm, onBack = { nav.popBackStack() })
        }

        composable(Routes.MAIN) {
            MainScreen(
                repo = repo,
                onTutorClick = { nav.navigate(Routes.tutor(it)) },
                onBookingClick = { nav.navigate(Routes.booking(it)) },
                onConversationClick = { nav.navigate(Routes.chat(it)) },
                onNotifications = { nav.navigate(Routes.NOTIFICATIONS) },
            )
        }

        composable(Routes.TUTOR, arguments = idArg) { entry ->
            val id = entry.arguments!!.getLong("id")
            val vm: TutorDetailViewModel = viewModel { TutorDetailViewModel(repo, id) }
            TutorDetailScreen(
                vm = vm,
                onBack = { nav.popBackStack() },
                // Đặt xong chuyển thẳng sang thanh toán; thanh toán xong về chi tiết buổi học
                onBooked = { booking -> nav.navigate(Routes.payment(booking.id)) },
                onOpenChat = { nav.navigate(Routes.chat(it)) },
            )
        }

        composable(Routes.BOOKING, arguments = idArg) { entry ->
            val id = entry.arguments!!.getLong("id")
            val vm: BookingDetailViewModel = viewModel { BookingDetailViewModel(repo, id) }
            // Quay lại từ màn thanh toán thì tải lại trạng thái
            LaunchedEffect(Unit) { vm.load() }
            BookingDetailScreen(
                vm = vm,
                onBack = { nav.popBackStack() },
                onPay = { nav.navigate(Routes.payment(it)) },
                onOpenChat = { nav.navigate(Routes.chat(it)) },
            )
        }

        composable(Routes.PAYMENT, arguments = idArg) { entry ->
            val id = entry.arguments!!.getLong("id")
            val vm: PaymentViewModel = viewModel { PaymentViewModel(repo, id) }
            PaymentScreen(
                vm = vm,
                onBack = { nav.popBackStack() },
                onDone = {
                    nav.navigate(Routes.booking(id)) {
                        popUpTo(Routes.PAYMENT) { inclusive = true }
                        launchSingleTop = true
                    }
                },
            )
        }

        composable(Routes.CHAT, arguments = idArg) { entry ->
            val id = entry.arguments!!.getLong("id")
            val vm: ChatViewModel = viewModel { ChatViewModel(repo, id) }
            ChatScreen(vm, onBack = { nav.popBackStack() })
        }

        composable(Routes.NOTIFICATIONS) {
            val vm: NotificationsViewModel = viewModel { NotificationsViewModel(repo) }
            NotificationsScreen(vm, onBack = { nav.popBackStack() }, onOpenBooking = { nav.navigate(Routes.booking(it)) })
        }
    }
}
