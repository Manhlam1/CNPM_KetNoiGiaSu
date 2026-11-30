import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Loader2, XCircle, RotateCcw } from 'lucide-react';
import { bookingApi } from '../../api/bookingApi';
import { Button } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const PAID = ['CONFIRMED', 'AWAITING_CONFIRMATION', 'COMPLETED', 'DISPUTED'];
const MAX_POLLS = 10;

/**
 * Kết quả thật lấy từ buổi học trên backend, không tin `?status=` trên URL
 * (cổng có thể báo thành công trong khi tiền tới sau giờ giữ chỗ và đã được tự hoàn).
 * @param {{ status: string, payment?: { escrowStatus: string } | null }} b
 * @param {string | null} urlStatus
 */
function viewOf(b, urlStatus) {
  if (PAID.includes(b.status)) return 'success';
  if (b.payment?.escrowStatus === 'REFUNDED') return 'refunded';
  // Cổng báo thành công nhưng backend chưa nhận IPN: chờ thêm
  if (urlStatus === 'success') return 'processing';
  if (b.status === 'PENDING_PAYMENT') return 'failed';
  return 'expired';
}

const VIEW = {
  success: {
    icon: CheckCircle2,
    tone: 'text-ok',
    title: 'Thanh toán thành công',
    body: 'TutorHub đang giữ học phí. Sau buổi học, hãy vào trang buổi học bấm “Xác nhận hoàn tất” để gia sư nhận tiền.',
  },
  refunded: {
    icon: RotateCcw,
    tone: 'text-info',
    title: 'Đã hoàn tiền',
    body: 'Khoản thanh toán tới sau khi hết thời gian giữ chỗ nên đã được hoàn vào ví của bạn. Hãy chọn khung giờ khác.',
  },
  failed: {
    icon: XCircle,
    tone: 'text-redpen',
    title: 'Thanh toán chưa thành công',
    body: 'Bạn chưa bị trừ tiền. Có thể thanh toán lại trong thời gian giữ chỗ.',
  },
  processing: {
    icon: Clock,
    tone: 'text-warn',
    title: 'Đang chờ cổng thanh toán xác nhận',
    body: 'Cổng thanh toán báo đã trừ tiền nhưng TutorHub chưa nhận được xác nhận. Trang sẽ tự cập nhật, bạn cũng có thể xem lại trong trang buổi học sau ít phút.',
  },
  expired: {
    icon: XCircle,
    tone: 'text-redpen',
    title: 'Buổi học không còn giữ chỗ',
    body: 'Thời gian giữ chỗ đã hết hoặc buổi học đã bị hủy. Hãy chọn khung giờ khác.',
  },
  checking: {
    icon: Loader2,
    tone: 'text-ink-soft animate-spin',
    title: 'Đang kiểm tra kết quả thanh toán…',
    body: '',
  },
  invalid: {
    icon: XCircle,
    tone: 'text-redpen',
    title: 'Không xác thực được kết quả',
    body: 'Chữ ký từ cổng thanh toán không hợp lệ. Vui lòng kiểm tra lại trạng thái buổi học.',
  },
};

export function PaymentResultPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const urlStatus = params.get('status');
  const bookingId = params.get('bookingId');
  const canCheck = Boolean(user && bookingId && urlStatus !== 'invalid');
  const [server, setServer] = useState(/** @type {string | null} */ (canCheck ? 'checking' : null));

  useEffect(() => {
    if (!canCheck) return undefined;
    let stop = false;
    let polls = 0;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    const check = async () => {
      try {
        const b = /** @type {any} */ (await bookingApi.detail(bookingId));
        if (stop) return;
        const v = viewOf(b, urlStatus);
        setServer(v);
        if (v === 'processing' && ++polls < MAX_POLLS) timer = setTimeout(check, 3000);
      } catch {
        if (!stop) setServer(null); // không đọc được buổi học thì hiện theo URL
      }
    };
    check();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [canCheck, bookingId, urlStatus]);

  const v = VIEW[server || urlStatus || 'invalid'] || VIEW.invalid;
  const Icon = v.icon;
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <Icon className={`mx-auto size-14 ${v.tone}`} />
      <h1 className="mt-4 text-2xl font-bold">{v.title}</h1>
      {v.body && <p className="mt-2 text-ink-soft">{v.body}</p>}
      <div className="mt-6 flex justify-center gap-2">
        {bookingId && <Button to={`/app/bookings/${bookingId}`}>Xem buổi học</Button>}
        <Button variant="secondary" to="/app/bookings">
          Lịch học của tôi
        </Button>
      </div>
    </div>
  );
}
