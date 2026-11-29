import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './ui';

/** Khung chờ lúc đang kiểm tra phiên đăng nhập (chưa có layout nên tự thêm lề) */
const FullPageLoader = () => (
  <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
    <PageLoader />
  </div>
);

/** Bọc route cần đăng nhập; roles = danh sách vai trò được vào */
export function RequireAuth({ roles, children }) {
  const { user, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <FullPageLoader />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return children;
}

/** Trang chỉ dành cho khách (đã đăng nhập thì vào /app) */
export function GuestOnly({ children }) {
  const { user, initializing } = useAuth();
  if (initializing) return <FullPageLoader />;
  if (user) return <Navigate to="/app" replace />;
  return children;
}
