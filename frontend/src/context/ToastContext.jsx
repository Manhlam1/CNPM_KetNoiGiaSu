import { toast as sonner } from 'sonner';
import { Toaster } from '../components/ui/sonner';

/**
 * Thông báo nhỏ góc màn hình: toast.success('Đã lưu')
 * Từ 30/11/2026 dùng Sonner (thư viện toast của shadcn/ui): xếp chồng, vuốt để tắt,
 * có nút đóng. Giữ nguyên API cũ: const toast = useToast(); toast.success / error / info.
 */
const api = {
  success: (m) => sonner.success(m),
  error: (m) => sonner.error(m, { duration: 6000 }),
  info: (m) => sonner.info(m),
};

export function ToastProvider({ children }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        closeButton
        richColors={false}
        toastOptions={{
          classNames: {
            toast: 'font-[family-name:var(--font-sans)] text-[15px] !text-ink',
            success: '[&_[data-icon]]:text-ok',
            error: '[&_[data-icon]]:text-redpen',
            info: '[&_[data-icon]]:text-violet',
          },
        }}
      />
    </>
  );
}

export const useToast = () => api;
