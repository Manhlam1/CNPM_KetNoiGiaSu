import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageLoader } from './components/ui';
import { AppLayout } from './components/layout/AppLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { GuestOnly, RequireAuth } from './components/RequireAuth';

// Mỗi trang được tải lười (lazy): trình duyệt chỉ tải code của trang đang mở,
// nên lần vào đầu tiên nhẹ hơn nhiều. Trong lúc tải hiện khung chờ PageLoader.
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const LoginPage = lazy(() => import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const VerifyOtpPage = lazy(() => import('./pages/auth/VerifyOtpPage').then((m) => ({ default: m.VerifyOtpPage })));
const MailboxPage = lazy(() => import('./pages/dev/MailboxPage').then((m) => ({ default: m.MailboxPage })));
const HomePage = lazy(() => import('./pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const DashboardPage = lazy(() => import('./pages/app/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('./pages/app/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const UsersPage = lazy(() => import('./pages/admin/UsersPage').then((m) => ({ default: m.UsersPage })));
const ConfigsPage = lazy(() => import('./pages/admin/ConfigsPage').then((m) => ({ default: m.ConfigsPage })));
const AuditLogsPage = lazy(() => import('./pages/admin/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));
const TutorApplicationsPage = lazy(() => import('./pages/admin/TutorApplicationsPage').then((m) => ({ default: m.TutorApplicationsPage })));
const TutorSearchPage = lazy(() => import('./pages/public/TutorSearchPage').then((m) => ({ default: m.TutorSearchPage })));
const TutorDetailPage = lazy(() => import('./pages/public/TutorDetailPage').then((m) => ({ default: m.TutorDetailPage })));
const TutorProfilePage = lazy(() => import('./pages/tutor/TutorProfilePage').then((m) => ({ default: m.TutorProfilePage })));
const SchedulePage = lazy(() => import('./pages/tutor/SchedulePage').then((m) => ({ default: m.SchedulePage })));
const BookingsPage = lazy(() => import('./pages/app/BookingsPage').then((m) => ({ default: m.BookingsPage })));
const BookingDetailPage = lazy(() => import('./pages/app/BookingDetailPage').then((m) => ({ default: m.BookingDetailPage })));
const WalletPage = lazy(() => import('./pages/app/WalletPage').then((m) => ({ default: m.WalletPage })));
const PaymentsPage = lazy(() => import('./pages/app/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const MockGatewayPage = lazy(() => import('./pages/payment/MockGatewayPage').then((m) => ({ default: m.MockGatewayPage })));
const PaymentResultPage = lazy(() => import('./pages/payment/PaymentResultPage').then((m) => ({ default: m.PaymentResultPage })));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage').then((m) => ({ default: m.AdminBookingsPage })));
const FinancePage = lazy(() => import('./pages/admin/FinancePage').then((m) => ({ default: m.FinancePage })));
const WithdrawalsPage = lazy(() => import('./pages/admin/WithdrawalsPage').then((m) => ({ default: m.WithdrawalsPage })));
const DemoToolsPage = lazy(() => import('./pages/admin/DemoToolsPage').then((m) => ({ default: m.DemoToolsPage })));
const MessagesPage = lazy(() => import('./pages/app/MessagesPage').then((m) => ({ default: m.MessagesPage })));
const NotificationsPage = lazy(() => import('./pages/app/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const DisputesPage = lazy(() => import('./pages/app/DisputesPage').then((m) => ({ default: m.DisputesPage })));
const DisputeNewPage = lazy(() => import('./pages/app/DisputeNewPage').then((m) => ({ default: m.DisputeNewPage })));
const DisputeDetailPage = lazy(() => import('./pages/app/DisputeDetailPage').then((m) => ({ default: m.DisputeDetailPage })));
const AdminDisputesPage = lazy(() => import('./pages/admin/AdminDisputesPage').then((m) => ({ default: m.AdminDisputesPage })));

const ADMIN = ['ADMIN'];
const TUTOR = ['TUTOR'];
const STUDENT = ['STUDENT'];
const STUDENT_OR_TUTOR = ['STUDENT', 'TUTOR'];

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/tutors" element={<TutorSearchPage />} />
          <Route path="/tutors/:id" element={<TutorDetailPage />} />
          <Route path="/dev/mailbox" element={<MailboxPage />} />
          <Route path="/payment/result" element={<PaymentResultPage />} />
        </Route>
        <Route
          path="/payment/mock"
          element={
            <RequireAuth roles={STUDENT}>
              <MockGatewayPage />
            </RequireAuth>
          }
        />

        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />
        <Route
          path="/verify-otp"
          element={
            <GuestOnly>
              <VerifyOtpPage />
            </GuestOnly>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestOnly>
              <ForgotPasswordPage />
            </GuestOnly>
          }
        />

        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route
            path="messages"
            element={
              <RequireAuth roles={['STUDENT', 'TUTOR']}>
                <MessagesPage />
              </RequireAuth>
            }
          />
          <Route
            path="messages/:id"
            element={
              <RequireAuth roles={['STUDENT', 'TUTOR']}>
                <MessagesPage />
              </RequireAuth>
            }
          />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route
            path="disputes"
            element={
              <RequireAuth roles={['STUDENT', 'TUTOR']}>
                <DisputesPage />
              </RequireAuth>
            }
          />
          <Route
            path="disputes/new"
            element={
              <RequireAuth roles={STUDENT}>
                <DisputeNewPage />
              </RequireAuth>
            }
          />
          <Route path="disputes/:id" element={<DisputeDetailPage />} />
          <Route
            path="admin/disputes"
            element={
              <RequireAuth roles={ADMIN}>
                <AdminDisputesPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/disputes/:id"
            element={
              <RequireAuth roles={ADMIN}>
                <DisputeDetailPage />
              </RequireAuth>
            }
          />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="bookings/:id" element={<BookingDetailPage />} />
          <Route
            path="payments"
            element={
              <RequireAuth roles={STUDENT}>
                <PaymentsPage />
              </RequireAuth>
            }
          />
          <Route
            path="wallet"
            element={
              <RequireAuth roles={STUDENT_OR_TUTOR}>
                <WalletPage />
              </RequireAuth>
            }
          />
          <Route
            path="tutor/schedule"
            element={
              <RequireAuth roles={TUTOR}>
                <SchedulePage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/bookings"
            element={
              <RequireAuth roles={ADMIN}>
                <AdminBookingsPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/finance"
            element={
              <RequireAuth roles={ADMIN}>
                <FinancePage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/withdrawals"
            element={
              <RequireAuth roles={ADMIN}>
                <WithdrawalsPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/demo"
            element={
              <RequireAuth roles={ADMIN}>
                <DemoToolsPage />
              </RequireAuth>
            }
          />
          <Route
            path="tutor/profile"
            element={
              <RequireAuth roles={TUTOR}>
                <TutorProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/tutors"
            element={
              <RequireAuth roles={ADMIN}>
                <TutorApplicationsPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/users"
            element={
              <RequireAuth roles={ADMIN}>
                <UsersPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/configs"
            element={
              <RequireAuth roles={ADMIN}>
                <ConfigsPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin/audit-logs"
            element={
              <RequireAuth roles={ADMIN}>
                <AuditLogsPage />
              </RequireAuth>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
