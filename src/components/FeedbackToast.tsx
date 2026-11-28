import { AlertCircle, CheckCircle2 } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

interface FeedbackToastProps {
  toast: ToastMessage | null;
}

export function FeedbackToast({ toast }: FeedbackToastProps) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 lg:top-auto lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 flex items-center gap-3 rounded-xl bg-[#18221E] border border-[#26332D] px-4 py-3 shadow-xl"
    >
      {isSuccess ? (
        <CheckCircle2 className="h-5 w-5 text-[#45D99D] shrink-0" />
      ) : (
        <AlertCircle className="h-5 w-5 text-[#F06D70] shrink-0" />
      )}
      <span className="text-sm font-medium text-[#F1F5F2]">{toast.text}</span>
    </div>
  );
}
