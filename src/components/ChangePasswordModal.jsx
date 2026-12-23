import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';

export default function ChangePasswordModal({ onClose, onChangePassword }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!currentPassword.trim()) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 4) {
      setError('Your new password should be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setBusy(true);
    try {
      const ok = await onChangePassword(currentPassword, newPassword);
      if (!ok) {
        setError('Your current password is incorrect.');
        return;
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="change-pw-title">
      <div className="modal-card modal-narrow" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">Privacy &amp; Key</p>
            <h2 className="modal-title" id="change-pw-title">
              Change <em>Password</em>
            </h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="cp-current">
              Current Password
            </label>
            <div className="input-shell">
              <Lock size={15} className="input-lead-icon" />
              <input
                id="cp-current"
                type={showAll ? 'text' : 'password'}
                className="text-input has-lead has-trail"
                placeholder="Enter current password…"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoFocus
              />
              <button
                type="button"
                className="input-trail-btn"
                onClick={() => setShowAll((prev) => !prev)}
                aria-label={showAll ? 'Hide passwords' : 'Show passwords'}
              >
                {showAll ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="cp-new">
              New Password
            </label>
            <div className="input-shell">
              <KeyRound size={15} className="input-lead-icon" />
              <input
                id="cp-new"
                type={showAll ? 'text' : 'password'}
                className="text-input has-lead"
                placeholder="At least 4 characters…"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="cp-confirm">
              Confirm New Password
            </label>
            <div className="input-shell">
              <KeyRound size={15} className="input-lead-icon" />
              <input
                id="cp-confirm"
                type={showAll ? 'text' : 'password'}
                className="text-input has-lead"
                placeholder="Re-enter new password…"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <div className="form-alert error" role="alert">
              {error}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-soft" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-plum" disabled={busy}>
              <ShieldCheck size={15} />
              <span>{busy ? 'Saving…' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
