import { useMemo, useState } from 'react';
import { BookOpen, Download, Sparkles, Trash2 } from 'lucide-react';
import { formatLedgerTime } from '../utils/dates';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'status', label: 'Progress' },
  { id: 'files', label: 'Files' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'alarms', label: 'Alarms' },
];

export default function ActionLedger({ entries, onClear }) {
  const [activeFilter, setActiveFilter] = useState('all');

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return entries;
    return entries.filter((entry) => entry.group === activeFilter);
  }, [entries, activeFilter]);

  const handleExport = () => {
    const lines = [
      'Timestamp,Category,Action,Subject,Details',
      ...entries.map((e) =>
        [
          `"${formatLedgerTime(e.timestamp)}"`,
          `"${e.group || 'general'}"`,
          `"${(e.action || '').replaceAll('"', '""')}"`,
          `"${(e.subject || '').replaceAll('"', '""')}"`,
          `"${(e.detail || '').replaceAll('"', '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roaa-action-ledger.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <section className="atelier-panel" id="ledger-section" aria-labelledby="ledger-heading">
      <div className="panel-head">
        <div>
          <p className="section-eyebrow">
            <BookOpen size={13} />
            <span>Saved Activity Ribbon</span>
          </p>
          <h2 className="panel-title" id="ledger-heading">
            Action <em>Ledger</em>
          </h2>
        </div>

        <div className="panel-head-right">
          <span className="soft-badge">{entries.length} entries</span>
          {entries.length > 0 && (
            <>
              <button type="button" className="btn btn-soft btn-sm" onClick={handleExport}>
                <Download size={13} />
                <span>Export CSV</span>
              </button>
              <button type="button" className="btn btn-soft btn-sm btn-quiet-danger" onClick={onClear}>
                <Trash2 size={13} />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="ledger-filter-row">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`filter-pill ${activeFilter === tab.id ? 'is-active' : ''}`}
            onClick={() => setActiveFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-well">
          <Sparkles size={22} className="empty-icon" />
          <p className="empty-title">Your journal ledger is quiet</p>
          <p className="empty-desc">
            Every Done / Not Done submission, checkpoint, note, file upload, edit, and reminder will be recorded here automatically.
          </p>
        </div>
      ) : (
        <ol className="ledger-timeline">
          {filtered.slice(0, 60).map((entry) => (
            <li key={entry.id} className="ledger-entry">
              <span className={`ledger-dot group-${entry.group || 'status'}`} aria-hidden="true" />
              <div className="ledger-card">
                <div className="ledger-card-top">
                  <div className="ledger-badges">
                    <span className={`ledger-action-pill group-${entry.group || 'status'}`}>
                      {entry.action}
                    </span>
                    {entry.subject && <strong className="ledger-subject">{entry.subject}</strong>}
                  </div>
                  <time className="ledger-time" dateTime={entry.timestamp}>
                    {formatLedgerTime(entry.timestamp)}
                  </time>
                </div>
                {entry.detail && <p className="ledger-detail">{entry.detail}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
