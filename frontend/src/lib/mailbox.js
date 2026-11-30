// @ts-check
// Vé xem hộp thư demo: backend phát khi đăng ký / gửi lại mã (chỉ ở chế độ demo).
// Vé chỉ mở được thư mã OTP đăng ký của đúng email đó, hết hạn sau 30 phút.

const KEY = 'tutorhub-mailbox-ticket';

/** @param {string | undefined | null} ticket */
export function saveMailboxTicket(ticket) {
  if (!ticket) return;
  try {
    localStorage.setItem(KEY, ticket);
  } catch {
    // trình duyệt chặn lưu trữ: người dùng vẫn đăng nhập admin để xem được
  }
}

/** @returns {string | null} */
export function mailboxTicket() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
