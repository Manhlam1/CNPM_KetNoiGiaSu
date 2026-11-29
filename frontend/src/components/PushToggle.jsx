import { useEffect, useState } from 'react';
import { BellOff, BellRing } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { disablePush, enablePush, pushStatus, pushSupported } from '../lib/pwa';
import { Button } from './ui';

/** Bật/tắt thông báo đẩy trên thiết bị đang dùng (nhận thông báo cả khi đã đóng tab) */
export function PushToggle() {
  const toast = useToast();
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    pushStatus()
      .then((s) => alive && setState(s))
      .catch(() => alive && setState({ supported: false }));
    return () => {
      alive = false;
    };
  }, []);

  if (!pushSupported() || !state?.supported) return null;

  const blocked = state.permission === 'denied' && !state.enabled;

  const toggle = async () => {
    setBusy(true);
    try {
      if (state.enabled) {
        await disablePush();
        toast.info('Đã tắt thông báo trên thiết bị này');
      } else {
        await enablePush();
        toast.success('Đã bật thông báo. TutorHub sẽ báo cả khi bạn đóng trang.');
      }
      setState(await pushStatus());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="secondary"
      onClick={toggle}
      loading={busy}
      disabled={blocked}
      tooltip={blocked ? 'Trình duyệt đang chặn thông báo. Bấm biểu tượng ổ khóa cạnh địa chỉ trang để cho phép.' : undefined}
    >
      {state.enabled ? <BellOff className="size-4" /> : <BellRing className="size-4" />}
      {state.enabled ? 'Tắt thông báo trên thiết bị này' : 'Bật thông báo trên thiết bị này'}
    </Button>
  );
}
