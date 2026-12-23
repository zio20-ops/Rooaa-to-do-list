import { useRef, useState } from 'react';
import { FileUp, Paperclip, UploadCloud, X } from 'lucide-react';
import { formatFileSize } from '../utils/dates';

export default function FileUploaderModal({
  subjects,
  defaultSubjectId = '',
  onClose,
  onUploadFiles,
}) {
  const [subjectId, setSubjectId] = useState(defaultSubjectId || subjects[0]?.id || '');
  const [customLabel, setCustomLabel] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const acceptFiles = (fileList) => {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    setError('');
    setSelectedFiles((prev) => {
      const existingKeys = new Set(prev.map((f) => `${f.name}:${f.size}`));
      const unique = arr.filter((f) => !existingKeys.has(`${f.name}:${f.size}`));
      return [...prev, ...unique];
    });
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    acceptFiles(event.dataTransfer.files);
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!subjectId) {
      setError('Please pick a subject to attach your file to.');
      return;
    }
    if (!selectedFiles.length) {
      setError('Please choose at least one file to upload.');
      return;
    }

    setBusy(true);
    try {
      await onUploadFiles({
        subjectId,
        files: selectedFiles,
        customLabel: selectedFiles.length === 1 ? customLabel : '',
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save the uploaded file. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="upload-modal-title">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">IndexedDB Vault</p>
            <h2 className="modal-title" id="upload-modal-title">
              Attach a <em>Study File</em>
            </h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="upload-subject-select">
              Attach to Subject
            </label>
            <select
              id="upload-subject-select"
              className="select-input"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              {subjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.orderLabel ? `${item.orderLabel} · ` : ''}
                  {item.subject}
                </option>
              ))}
            </select>
          </div>

          <div
            className={`dropzone ${dragActive ? 'is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="visually-hidden"
              onChange={(e) => {
                acceptFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="dropzone-icon">
              <UploadCloud size={26} />
            </div>
            <p className="dropzone-title">
              Drop files here or <span>browse your device</span>
            </p>
            <p className="dropzone-hint">
              PDFs, slides, DOCX, images, summaries — any file stays saved locally in your browser.
            </p>
          </div>

          {selectedFiles.length === 1 && (
            <div className="field-group">
              <label className="field-label" htmlFor="upload-custom-label">
                Friendly Title (optional)
              </label>
              <input
                id="upload-custom-label"
                type="text"
                className="text-input"
                placeholder="e.g., My Chapter 2 Cheat Sheet"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
              />
            </div>
          )}

          {selectedFiles.length > 0 && (
            <ul className="queued-files-list">
              {selectedFiles.map((file, idx) => (
                <li key={`${file.name}-${file.size}-${idx}`} className="queued-file-row">
                  <div className="queued-file-meta">
                    <Paperclip size={14} />
                    <span className="queued-file-name">{file.name}</span>
                    <span className="queued-file-size">{formatFileSize(file.size)}</span>
                  </div>
                  <button
                    type="button"
                    className="queued-file-remove"
                    onClick={() => handleRemoveFile(idx)}
                    aria-label={`Remove ${file.name}`}
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <div className="form-alert error" role="alert">
              {error}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-soft" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-plum" disabled={busy || !selectedFiles.length}>
              <FileUp size={15} />
              <span>
                {busy
                  ? 'Saving to vault…'
                  : selectedFiles.length > 1
                    ? `Attach ${selectedFiles.length} Files`
                    : 'Attach File'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
