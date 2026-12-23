import { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_SYNC_KEY, isCloudConfigured, SUPABASE_SETUP_SQL } from '../utils/cloudSync';
import { formatLedgerTime } from '../utils/dates';

export default function SyncModal({
  config,
  syncStatus,
  syncError,
  lastSyncedAt,
  onClose,
  onSaveConfig,
  onDisconnect,
  onSyncNow,
  onExportBackup,
  onImportBackup,
}) {
  const [supabaseUrl, setSupabaseUrl] = useState(config.supabaseUrl || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(config.supabaseAnonKey || '');
  const [syncKey, setSyncKey] = useState(config.syncKey || DEFAULT_SYNC_KEY);
  const [showSql, setShowSql] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const connected = isCloudConfigured(config);

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    const url = supabaseUrl.trim().replace(/\/+$/, '');
    const key = supabaseAnonKey.trim();
    const room = syncKey.trim() || DEFAULT_SYNC_KEY;

    if (!url || !/^https?:\/\//i.test(url)) {
      setFormError('Enter your full Supabase Project URL (starting with https://).');
      return;
    }
    if (!key) {
      setFormError('Enter your Supabase anon / publishable API key.');
      return;
    }

    setBusy(true);
    try {
      await onSaveConfig({ supabaseUrl: url, supabaseAnonKey: key, syncKey: room });
    } catch (err) {
      setFormError(err?.message || 'Could not connect to cloud sync.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFormError('');
    try {
      const text = await file.text();
      onImportBackup(text);
    } catch (err) {
      setFormError(err?.message || 'Could not read that backup file.');
    }
  };

  const statusText =
    syncStatus === 'syncing'
      ? 'Syncing changes…'
      : syncStatus === 'synced'
        ? 'Cloud sync is live'
        : syncStatus === 'offline'
          ? 'Offline — changes queued safely'
          : syncStatus === 'error'
            ? 'Sync needs attention'
            : 'Saved locally on this device';

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">Always Saved &amp; Synced</p>
            <h2 className="modal-title" id="sync-modal-title">
              Cloud <em>Sync</em> &amp; Backup
            </h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className={`sync-status-card status-${syncStatus}`}>
            <div className="sync-status-left">
              {syncStatus === 'offline' || syncStatus === 'error' ? (
                <CloudOff size={18} />
              ) : (
                <Cloud size={18} />
              )}
              <div>
                <strong>{statusText}</strong>
                <p>
                  {lastSyncedAt
                    ? `Last cloud sync: ${formatLedgerTime(lastSyncedAt)}`
                    : connected
                      ? 'Ready to push your latest study actions.'
                      : 'Open tabs sync instantly & auto-save keeps progress safe when closed. Connect Supabase below to sync across phones and laptops anywhere.'}
                </p>
              </div>
            </div>
            {connected && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={onSyncNow}
                disabled={syncStatus === 'syncing'}
              >
                <RefreshCw size={13} className={syncStatus === 'syncing' ? 'spin-icon' : ''} />
                <span>Sync Now</span>
              </button>
            )}
          </div>

          {syncError && (
            <div className="form-alert error" role="alert">
              {syncError}
            </div>
          )}

          <form className="sync-form" onSubmit={handleSave}>
            <div className="field-group">
              <label className="field-label" htmlFor="sync-url">
                Supabase Project URL
              </label>
              <input
                id="sync-url"
                type="url"
                className="text-input"
                placeholder="https://your-project.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="sync-anon-key">
                Anon / Publishable Key
              </label>
              <input
                id="sync-anon-key"
                type="text"
                className="text-input"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6…"
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="sync-room-key">
                Sync Room Name
              </label>
              <input
                id="sync-room-key"
                type="text"
                className="text-input"
                placeholder={DEFAULT_SYNC_KEY}
                value={syncKey}
                onChange={(e) => setSyncKey(e.target.value)}
              />
            </div>

            {formError && (
              <div className="form-alert error" role="alert">
                {formError}
              </div>
            )}

            <div className="sync-form-actions">
              {connected && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm btn-quiet-danger"
                  onClick={onDisconnect}
                >
                  Disconnect Cloud
                </button>
              )}
              <button type="submit" className="btn btn-plum btn-sm" disabled={busy}>
                <Check size={14} />
                <span>{busy ? 'Connecting…' : connected ? 'Update & Sync' : 'Connect Cloud Sync'}</span>
              </button>
            </div>
          </form>

          <div className="sync-guide-box">
            <button
              type="button"
              className="sync-guide-toggle"
              onClick={() => setShowSql((prev) => !prev)}
            >
              <span>{showSql ? 'Hide' : 'Show'} 1-minute Supabase SQL setup</span>
              <span className="sync-guide-arrow">{showSql ? '−' : '+'}</span>
            </button>

            {showSql && (
              <div className="sync-sql-wrap">
                <pre className="sync-sql-pre">{SUPABASE_SETUP_SQL}</pre>
                <button type="button" className="btn btn-soft btn-sm" onClick={handleCopySql}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copied ? 'Copied SQL' : 'Copy SQL'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="sync-backup-row">
            <div>
              <strong className="sync-backup-title">Portable Backup File</strong>
              <p className="sync-backup-sub">Move your entire schedule, notes, ledger &amp; alarms in one file.</p>
            </div>
            <div className="sync-backup-btns">
              <button type="button" className="btn btn-soft btn-sm" onClick={onExportBackup}>
                <Download size={13} />
                <span>Export</span>
              </button>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={13} />
                <span>Import</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="visually-hidden"
                onChange={handleImportFile}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
