import { createContext, useCallback, useContext, useRef, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';

const ConfirmCtx = createContext(null);

// tone -> variant của Button (ok = xanh lá, danger = đỏ)
const VARIANT = { ok: 'ok', danger: 'destructive', primary: 'default' };

/**
 * Hộp "Bạn chắc chứ?" trước các thao tác liên quan đến tiền.
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: 'Duyệt rút tiền?', description: '…', confirmText: 'Duyệt', tone: 'ok' }))) return;
 */
export function ConfirmProvider({ children }) {
  const [opts, setOpts] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (o) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setOpts(o);
      }),
    [],
  );
  const close = (ok) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpts(null);
  };

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <AlertDialog open={!!opts} onOpenChange={(o) => !o && close(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{opts?.title}</AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] text-ink-soft">{opts?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => close(false)}>{opts?.cancelText || 'Quay lại'}</AlertDialogCancel>
            <AlertDialogAction variant={VARIANT[opts?.tone] || 'default'} onClick={() => close(true)}>
              {opts?.confirmText || 'Đồng ý'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmCtx.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmCtx);
