import { useState } from 'react';
import { CalendarHeart, Check, X } from 'lucide-react';
import { ACCENT_KEYS, SUBJECT_ACCENTS } from '../data/schedule';
import { isoToRawDate, rawToISO } from '../utils/dates';

export default function TaskModal({ mode = 'add', initialTask = null, onClose, onSave }) {
  const isEdit = mode === 'edit' && Boolean(initialTask);
  const [subject, setSubject] = useState(initialTask?.subject || '');
  const [durationLabel, setDurationLabel] = useState(initialTask?.durationLabel || '2Days');
  const [finalDateISO, setFinalDateISO] = useState(
    initialTask?.finalDateISO || rawToISO(initialTask?.finalDateRaw || '') || '2027-01-18'
  );
  const [accent, setAccent] = useState(initialTask?.accent || 'rose');
  const [note, setNote] = useState(initialTask?.note || '');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = subject.trim();
    if (!trimmed) {
      setError('Please give this study task a subject name.');
      return;
    }
    const cleanDuration = durationLabel.trim() || '2Days';
    const numericDaysMatch = cleanDuration.match(/\d+/);
    const durationDays = numericDaysMatch ? Math.max(1, Number(numericDaysMatch[0])) : 2;
    const rawDate = isoToRawDate(finalDateISO) || initialTask?.finalDateRaw || '18/1/2027';

    onSave({
      id: initialTask?.id,
      subject: trimmed,
      durationLabel: cleanDuration,
      durationDays,
      finalDateISO,
      finalDateRaw: rawDate,
      accent,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">{isEdit ? 'Refine Entry' : 'New Chapter'}</p>
            <h2 className="modal-title" id="task-modal-title">
              {isEdit ? (
                <>
                  Edit <em>Study Task</em>
                </>
              ) : (
                <>
                  Add a <em>Study Task</em>
                </>
              )}
            </h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="task-subject">
              Subject / Task Title
            </label>
            <input
              id="task-subject"
              type="text"
              className="text-input"
              placeholder="e.g., Operating Systems Review"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              autoFocus
            />
          </div>

          <div className="field-row-two">
            <div className="field-group">
              <label className="field-label" htmlFor="task-duration">
                Study Window
              </label>
              <input
                id="task-duration"
                type="text"
                className="text-input"
                placeholder="e.g., 2Days"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="task-date">
                Final Date
              </label>
              <div className="input-shell">
                <CalendarHeart size={15} className="input-lead-icon" />
                <input
                  id="task-date"
                  type="date"
                  className="text-input has-lead"
                  value={finalDateISO}
                  onChange={(e) => setFinalDateISO(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Ribbon Shade</span>
            <div className="swatch-row">
              {ACCENT_KEYS.map((key) => {
                const palette = SUBJECT_ACCENTS[key];
                const selected = accent === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`swatch-btn ${selected ? 'is-active' : ''}`}
                    style={{ background: palette.soft, borderColor: selected ? palette.dot : palette.border }}
                    onClick={() => setAccent(key)}
                    aria-label={`Choose ${key} ribbon`}
                  >
                    <span className="swatch-dot" style={{ background: palette.dot }}>
                      {selected && <Check size={10} color="#fff" strokeWidth={3} />}
                    </span>
                    <span className="swatch-name">{key}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="task-note">
              Study Note (optional)
            </label>
            <textarea
              id="task-note"
              rows={3}
              className="textarea-input"
              placeholder="Chapters to prioritize, formulas to memorize, or a little pep talk…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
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
            <button type="submit" className="btn btn-plum">
              <Check size={15} />
              <span>{isEdit ? 'Save Changes' : 'Add to Schedule'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
