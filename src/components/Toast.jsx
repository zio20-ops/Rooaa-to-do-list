import { CheckCircle2, Info, Sparkles } from 'lucide-react';

export default function Toast({ toast }) {
  if (!toast) return null;
  const Icon =
    toast.tone === 'success' ? CheckCircle2 : toast.tone === 'info' ? Info : Sparkles;

  return (
    <div className={`toast-pill toast-${toast.tone || 'rose'}`} role="status" aria-live="polite">
      <Icon size={15} />
      <span>{toast.message}</span>
    </div>
  );
}
