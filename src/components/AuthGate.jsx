import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { BotanicalSprig, MonogramCrest, RibbonBowDivider } from './BotanicalArt';

export default function AuthGate({ hasPassword, onSetupPassword, onVerifyPassword }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    if (!hasPassword) {
      if (password.length < 4) {
        setError('Choose a password with at least 4 characters.');
        return;
      }
      if (password !== confirm) {
        setError('The two passwords do not match yet.');
        return;
      }
      setBusy(true);
      try {
        await onSetupPassword(password);
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const ok = await onVerifyPassword(password);
      if (!ok) {
        setError('That password did not match. Please try again.');
        setPassword('');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-stage">
      <div className="auth-ambient auth-ambient-one" aria-hidden="true" />
      <div className="auth-ambient auth-ambient-two" aria-hidden="true" />
      <BotanicalSprig className="auth-sprig auth-sprig-left" />
      <BotanicalSprig className="auth-sprig auth-sprig-right" />

      <main className="auth-envelope">
        <div className="auth-ribbon-top" aria-hidden="true" />
        <div className="auth-card">
          <div className="auth-seal-wrap">
            <MonogramCrest size={72} className="auth-seal" />
          </div>

          <p className="auth-eyebrow">
            <Sparkles size={12} />
            <span>Private Study Atelier · 2026–2027</span>
          </p>

          <h1 className="auth-title">
            {hasPassword ? (
              <>
                Welcome back, <em>Roaa</em>
              </>
            ) : (
              <>
                Seal <em>Roaa&rsquo;s</em> Study Planner
              </>
            )}
          </h1>

          <p className="auth-subtitle">
            {hasPassword
              ? 'Your winter finals schedule, 67 lecture files, notes, and reminders are safely tucked inside.'
              : 'Create a private password to keep your study schedule, personal notes, and uploaded files just for you.'}
          </p>

          <RibbonBowDivider className="auth-divider" />

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field-group">
              <label className="field-label" htmlFor="auth-password-input">
                {hasPassword ? 'Your Password' : 'Create a Password'}
              </label>
              <div className="input-shell">
                <Lock size={15} className="input-lead-icon" />
                <input
                  id="auth-password-input"
                  type={showPassword ? 'text' : 'password'}
                  className="text-input has-lead has-trail"
                  placeholder={hasPassword ? 'Enter your secret key…' : 'At least 4 characters…'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                  autoComplete={hasPassword ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="input-trail-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {!hasPassword && (
              <div className="field-group">
                <label className="field-label" htmlFor="auth-confirm-input">
                  Confirm Password
                </label>
                <div className="input-shell">
                  <KeyRound size={15} className="input-lead-icon" />
                  <input
                    id="auth-confirm-input"
                    type={showPassword ? 'text' : 'password'}
                    className="text-input has-lead"
                    placeholder="Repeat your password…"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="form-alert error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-plum btn-block auth-submit" disabled={busy}>
              <ShieldCheck size={16} />
              <span>
                {busy
                  ? 'Opening your planner…'
                  : hasPassword
                    ? 'Unlock My Planner'
                    : 'Set Password & Begin'}
              </span>
            </button>
          </form>

          <p className="auth-footnote">
            Stored locally on this device · Protected with SHA-256
          </p>
        </div>
      </main>
    </div>
  );
}
