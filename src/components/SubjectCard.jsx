import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  NotebookPen,
  Pencil,
  Presentation,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { SUBJECT_ACCENTS } from '../data/schedule';
import { daysUntil, formatCountdownLabel, formatFileSize } from '../utils/dates';
import { createBlobUrlForUploadedFile } from '../utils/fileStore';

const FILE_CATEGORIES = ['All', 'Lecture', 'Problems', 'Answers', 'Exam / Quiz', 'Uploaded'];

function getFileIcon(ext) {
  const upper = (ext || '').toUpperCase();
  if (upper === 'PPT' || upper === 'PPTX') return Presentation;
  if (upper === 'XLS' || upper === 'XLSX' || upper === 'CSV') return FileSpreadsheet;
  return FileText;
}

export default function SubjectCard({
  item,
  files,
  isExpanded,
  onToggleExpand,
  onToggleDay,
  onSetDone,
  onSaveNote,
  onAutoSaveNote,
  onEdit,
  onDelete,
  onOpenUpload,
  onDeleteUploadedFile,
}) {
  const accent = SUBJECT_ACCENTS[item.accent] || SUBJECT_ACCENTS.rose;
  const remainingDays = daysUntil(item.finalDateISO);
  const countdownText = item.done ? 'Complete' : formatCountdownLabel(remainingDays);
  const isSoon = !item.done && remainingDays !== null && remainingDays >= 0 && remainingDays <= 7;

  const [noteDraft, setNoteDraft] = useState(item.note || '');
  const [noteDirty, setNoteDirty] = useState(false);
  const [fileCategory, setFileCategory] = useState('All');
  const [fileSearch, setFileSearch] = useState('');

  useEffect(() => {
    setNoteDraft(item.note || '');
    setNoteDirty(false);
  }, [item.id, item.note]);

  useEffect(() => {
    if (!noteDirty || !onAutoSaveNote) return undefined;
    const timer = window.setTimeout(() => {
      onAutoSaveNote(item.id, noteDraft);
      setNoteDirty(false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [noteDirty, noteDraft, item.id, onAutoSaveNote]);

  const categoryCounts = useMemo(() => {
    const counts = { All: files.length };
    files.forEach((f) => {
      counts[f.category] = (counts[f.category] || 0) + 1;
    });
    return counts;
  }, [files]);

  const filteredFiles = useMemo(() => {
    const query = fileSearch.trim().toLowerCase();
    return files.filter((f) => {
      const catOk = fileCategory === 'All' || f.category === fileCategory;
      const queryOk = !query || f.name.toLowerCase().includes(query);
      return catOk && queryOk;
    });
  }, [files, fileCategory, fileSearch]);

  const handleOpenFile = (file, shouldDownload = false) => {
    if (file.isUploaded && file.data) {
      const url = createBlobUrlForUploadedFile(file);
      if (shouldDownload) {
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      return;
    }

    if (shouldDownload) {
      const a = document.createElement('a');
      a.href = file.url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      window.open(file.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleNoteSubmit = () => {
    onSaveNote(item.id, noteDraft);
    setNoteDirty(false);
  };

  const completedDays = (item.day1Done ? 1 : 0) + (item.day2Done ? 1 : 0);

  return (
    <article
      id={`subject-card-${item.id}`}
      className={`subject-card ${item.done ? 'is-done' : ''} ${isExpanded ? 'is-expanded' : ''}`}
      style={{
        '--card-accent': accent.dot,
        '--card-soft': accent.soft,
        '--card-border': accent.border,
      }}
    >
      <div className="subject-ribbon-bar" aria-hidden="true" />

      <div className="subject-card-main">
        <div className="subject-top-row">
          <div className="subject-identity">
            <span className="subject-numeral">{item.orderLabel || '—'}</span>
            <div className="subject-title-block">
              <div className="subject-title-line">
                <h3 className="subject-title">{item.subject}</h3>
                {item.done && (
                  <span className="subject-done-stamp">
                    <CheckCircle2 size={12} />
                    <span>Finished</span>
                  </span>
                )}
              </div>

              <div className="subject-meta-row">
                <span className="meta-pill meta-duration">
                  <Clock size={12} />
                  <span>{item.durationLabel}</span>
                </span>
                <span className="meta-pill meta-date">
                  <Calendar size={12} />
                  <span>{item.finalDateRaw}</span>
                </span>
                <span className={`meta-pill meta-countdown ${isSoon ? 'is-soon' : ''} ${item.done ? 'is-complete' : ''}`}>
                  {countdownText}
                </span>
                <button
                  type="button"
                  className="meta-pill meta-files-btn"
                  onClick={() => onToggleExpand(item.id)}
                >
                  <FolderOpen size={12} />
                  <span>
                    {files.length} {files.length === 1 ? 'file' : 'files'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="subject-quick-actions">
            <button
              type="button"
              className="tiny-icon-btn"
              onClick={() => onOpenUpload(item.id)}
              title="Attach a file to this subject"
              aria-label={`Upload file for ${item.subject}`}
            >
              <Upload size={14} />
            </button>
            <button
              type="button"
              className="tiny-icon-btn"
              onClick={() => onEdit(item)}
              title="Edit task"
              aria-label={`Edit ${item.subject}`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="tiny-icon-btn danger"
              onClick={() => onDelete(item)}
              title="Delete task"
              aria-label={`Delete ${item.subject}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="subject-controls-row">
          <div className="checkpoints-group">
            <span className="controls-caption">Checkpoints · {completedDays}/2</span>
            <div className="day-pills">
              <button
                type="button"
                className={`day-pill ${item.day1Done ? 'is-checked' : ''}`}
                onClick={() => onToggleDay(item.id, 'day1Done')}
                aria-pressed={item.day1Done}
              >
                <span className="day-circle">
                  {item.day1Done ? <Check size={11} strokeWidth={3} /> : null}
                </span>
                <span>Day 1</span>
              </button>
              <button
                type="button"
                className={`day-pill ${item.day2Done ? 'is-checked' : ''}`}
                onClick={() => onToggleDay(item.id, 'day2Done')}
                aria-pressed={item.day2Done}
              >
                <span className="day-circle">
                  {item.day2Done ? <Check size={11} strokeWidth={3} /> : null}
                </span>
                <span>Day 2</span>
              </button>
            </div>
          </div>

          <div className="submission-group">
            <div className="status-segmented" role="group" aria-label={`Status for ${item.subject}`}>
              <button
                type="button"
                className={`seg-btn ${item.done ? 'active-done' : ''}`}
                onClick={() => onSetDone(item.id, true)}
                aria-pressed={item.done}
              >
                <CheckCircle2 size={13} />
                <span>Done</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${!item.done ? 'active-todo' : ''}`}
                onClick={() => onSetDone(item.id, false)}
                aria-pressed={!item.done}
              >
                <Circle size={13} />
                <span>Not Done</span>
              </button>
            </div>

            <button
              type="button"
              className={`expand-drawer-btn ${isExpanded ? 'is-open' : ''}`}
              onClick={() => onToggleExpand(item.id)}
              aria-expanded={isExpanded}
            >
              <span>{isExpanded ? 'Hide Atelier' : 'Notes & Files'}</span>
              <ChevronDown size={15} className="expand-chevron" />
            </button>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="subject-drawer">
          <div className="drawer-notes">
            <div className="drawer-subhead">
              <span className="drawer-label">
                <NotebookPen size={14} />
                <span>Personal Study Notes</span>
              </span>
              <span className={`note-save-state ${noteDirty ? 'dirty' : ''}`}>
                {noteDirty ? 'Unsaved changes' : item.note ? 'Saved in journal' : 'Ready to write'}
              </span>
            </div>

            <textarea
              className="journal-textarea"
              rows={6}
              placeholder={`Jot down key formulas, weak topics, or page numbers for ${item.subject}…`}
              value={noteDraft}
              onChange={(e) => {
                setNoteDraft(e.target.value);
                setNoteDirty(e.target.value !== (item.note || ''));
              }}
              onBlur={() => {
                if (noteDirty && onAutoSaveNote) {
                  onAutoSaveNote(item.id, noteDraft);
                  setNoteDirty(false);
                }
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  handleNoteSubmit();
                }
              }}
            />

            <div className="drawer-note-footer">
              <span className="note-tip">Auto-saves as you type · Ctrl + S logs to ledger</span>
              <button
                type="button"
                className="btn btn-plum btn-sm"
                onClick={handleNoteSubmit}
                disabled={!noteDirty && !noteDraft.trim()}
              >
                <Save size={13} />
                <span>Save Note</span>
              </button>
            </div>
          </div>

          <div className="drawer-files">
            <div className="drawer-subhead">
              <span className="drawer-label">
                <FolderOpen size={14} />
                <span>Study Library ({files.length})</span>
              </span>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => onOpenUpload(item.id)}
              >
                <Upload size={13} />
                <span>Upload File</span>
              </button>
            </div>

            {files.length > 0 && (
              <div className="file-toolbar">
                <div className="file-category-tabs">
                  {FILE_CATEGORIES.filter((cat) => cat === 'All' || (categoryCounts[cat] || 0) > 0).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`cat-pill ${fileCategory === cat ? 'is-active' : ''}`}
                      onClick={() => setFileCategory(cat)}
                    >
                      <span>{cat}</span>
                      <span className="cat-count">{categoryCounts[cat] || 0}</span>
                    </button>
                  ))}
                </div>

                {files.length > 4 && (
                  <div className="file-search-wrap">
                    <Search size={13} />
                    <input
                      type="text"
                      placeholder="Filter files…"
                      value={fileSearch}
                      onChange={(e) => setFileSearch(e.target.value)}
                      aria-label={`Search files in ${item.subject}`}
                    />
                  </div>
                )}
              </div>
            )}

            {filteredFiles.length === 0 ? (
              <div className="empty-well empty-well-sm">
                <FolderOpen size={20} className="empty-icon" />
                <p className="empty-title">
                  {files.length === 0 ? 'No files attached yet' : 'No matching files'}
                </p>
                <p className="empty-desc">
                  {files.length === 0
                    ? 'Upload lecture slides, summaries, or practice sheets for this subject.'
                    : 'Try another category pill or clear your search filter.'}
                </p>
              </div>
            ) : (
              <ul className="files-list">
                {filteredFiles.map((file) => {
                  const Icon = getFileIcon(file.ext);
                  return (
                    <li key={file.id} className={`file-row ${file.isUploaded ? 'is-uploaded' : ''}`}>
                      <button
                        type="button"
                        className="file-open-main"
                        onClick={() => handleOpenFile(file, false)}
                        title={`Open ${file.name}`}
                      >
                        <span className={`file-ext-badge ext-${(file.ext || 'FILE').toLowerCase()}`}>
                          <Icon size={13} />
                          <span>{file.ext || 'FILE'}</span>
                        </span>
                        <span className="file-info">
                          <span className="file-name">{file.name}</span>
                          <span className="file-meta">
                            <span className={`file-cat-tag ${file.isUploaded ? 'uploaded' : ''}`}>
                              {file.category}
                            </span>
                            <span>{formatFileSize(file.sizeBytes)}</span>
                          </span>
                        </span>
                      </button>

                      <div className="file-row-actions">
                        <button
                          type="button"
                          className="tiny-icon-btn"
                          onClick={() => handleOpenFile(file, false)}
                          title="Open in new tab"
                          aria-label={`Open ${file.name}`}
                        >
                          <ExternalLink size={13} />
                        </button>
                        <button
                          type="button"
                          className="tiny-icon-btn"
                          onClick={() => handleOpenFile(file, true)}
                          title="Download file"
                          aria-label={`Download ${file.name}`}
                        >
                          <Download size={13} />
                        </button>
                        {file.isUploaded && (
                          <button
                            type="button"
                            className="tiny-icon-btn danger"
                            onClick={() => onDeleteUploadedFile(file)}
                            title="Delete uploaded file"
                            aria-label={`Delete ${file.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
