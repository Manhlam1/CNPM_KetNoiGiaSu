import { Link } from 'react-router-dom';
import { publicApi } from '../api/accountApi';
import { useAsync } from '../utils/useAsync';

/**
 * Ở chế độ demo (không có SMTP), chỉ đường tới hộp thư demo để lấy mã.
 * Mã đặt lại mật khẩu chỉ quản trị viên xem được, để người lạ không chiếm được tài khoản.
 * @param {{ purpose?: 'register' | 'reset' }} props
 */
export function DevMailHint({ purpose = 'register' }) {
  const { data } = useAsync(() => publicApi.devInfo(), []);
  if (!data?.mailboxEnabled) return null;
  return (
    <p className="rounded-[var(--radius-sm)] bg-warn-tint px-3 py-2 text-sm text-warn">
      Đang chạy chế độ demo, email không gửi thật.{' '}
      {purpose === 'register' ? (
        <>
          <Link to="/dev/mailbox" target="_blank" className="font-semibold underline">
            Mở hộp thư demo
          </Link>{' '}
          để xem mã OTP (chỉ thấy thư của email bạn vừa đăng ký).
        </>
      ) : (
        <>
          Mã đặt lại mật khẩu chỉ <b>quản trị viên</b> xem được: đăng nhập admin ở tab khác rồi mở{' '}
          <Link to="/dev/mailbox" target="_blank" className="font-semibold underline">
            Hộp thư demo
          </Link>
          .
        </>
      )}
    </p>
  );
}
