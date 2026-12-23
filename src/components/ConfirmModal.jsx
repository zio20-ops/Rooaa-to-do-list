import { Trash2, X } from 'lucide-react';

export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
}) {
  return (
    <div className="modal-backdrop" onClick={onCancel} role="dialog" aria-modal="true">
      <div className="modal-card modal-narrow" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">Just Checking</p>
            <h2 className="modal-title">{title}</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onCancel} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <p className="confirm-message">{message}</p>
          <div className="modal-actions">
            <button type="button" className="btn btn-soft" onClick={onCancel}>
              Keep It
            </button>
            <button type="button" className="btn btn-danger" onClick={onConfirm}>
              <Trash2 size={15} />
              <span>{confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
