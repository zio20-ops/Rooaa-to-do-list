import { Check } from 'lucide-react';
import { SUBJECT_ACCENTS } from '../data/schedule';
import { formatPrettyShortDate } from '../utils/dates';

export default function RibbonTimeline({ subjects, activeId, onJumpToSubject }) {
  if (!subjects.length) return null;

  return (
    <section className="timeline-strip" aria-label="Exam dates ribbon">
      <div className="timeline-track">
        <div className="timeline-line" aria-hidden="true" />
        {subjects.map((item) => {
          const palette = SUBJECT_ACCENTS[item.accent] || SUBJECT_ACCENTS.rose;
          const active = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`timeline-node ${item.done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}
              style={{ '--node-accent': palette.dot, '--node-soft': palette.soft }}
              onClick={() => onJumpToSubject(item.id)}
            >
              <span className="timeline-date">
                {formatPrettyShortDate(item.finalDateISO) || item.finalDateRaw}
              </span>
              <span className="timeline-dot">
                {item.done ? <Check size={11} strokeWidth={3} /> : null}
              </span>
              <span className="timeline-name">{item.subject}</span>
              <span className="timeline-days">{item.durationLabel}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
