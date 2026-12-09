'use client';
import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import { CheckCircleIcon, InfoIcon } from '@/components/icons';

type ToastKind = 'success' | 'error';

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {});

/** App-wide toast (MUI Snackbar) in place of alert(). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; kind: ToastKind; key: number; open: boolean }>({
    message: '',
    kind: 'success',
    key: 0,
    open: false,
  });

  const show = useCallback((message: string, kind: ToastKind = 'success') => {
    setToast((t) => ({ message, kind, key: t.key + 1, open: true }));
  }, []);

  const close = (_: unknown, reason?: string) => {
    if (reason === 'clickaway') return;
    setToast((t) => ({ ...t, open: false }));
  };

  const error = toast.kind === 'error';

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Snackbar key={toast.key} open={toast.open} autoHideDuration={3200} onClose={close}>
        <Alert
          onClose={close}
          role={error ? 'alert' : 'status'}
          icon={error ? <InfoIcon size={17} /> : <CheckCircleIcon size={17} />}
          className="toast"
          sx={{
            width: '100%',
            maxWidth: 480,
            mx: 'auto',
            borderColor: error ? 'var(--red-600)' : undefined,
            '& .MuiAlert-icon': { color: error ? 'var(--red-600)' : 'var(--green-700)', opacity: 1, mr: 1.25, py: 0.75 },
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/** Message of a thrown API error. */
export const errorMessage = (err: unknown, fallback = 'Something went wrong') =>
  err instanceof Error && err.message ? err.message : fallback;
