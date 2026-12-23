import { useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellOff,
  CalendarClock,
  Music,
  Play,
  Plus,
  Trash2,
  Volume2,
} from 'lucide-react';
import { ALARM_SOUNDS, playAlarmSound } from '../utils/alarmAudio';
import { formatReminderDateTime, getDefaultReminderDateTime } from '../utils/dates';

export default function ReminderPanel({
  subjects,
  reminders,
  alarmSettings,
  onUpdateAlarmSettings,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onTestAlarm,
}) {
  const defaults = getDefaultReminderDateTime();
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [date, setDate] = useState(defaults.date);
  const [time, setTime] = useState(defaults.time);
  const [soundId, setSoundId] = useState(alarmSettings.soundId || ALARM_SOUNDS[0].id);
  const [error, setError] = useState('');
  const [previewingId, setPreviewingId] = useState('');

  const handlePreview = (id) => {
    setPreviewingId(id);
    playAlarmSound(id, alarmSettings.volume);
    window.setTimeout(() => {
      setPreviewingId((curr) => (curr === id ? '' : curr));
    }, 1500);
  };

  const handleSoundSelect = (id) => {
    setSoundId(id);
    onUpdateAlarmSettings({ ...alarmSettings, soundId: id });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    if (!date || !time) {
      setError('Choose both a date and time for your reminder.');
      return;
    }
    const triggerDate = new Date(`${date}T${time}:00`);
    if (Number.isNaN(triggerDate.getTime())) {
      setError('Please enter a valid date and time.');
      return;
    }
    const chosenSubject = subjects.find((s) => s.id === subjectId);
    const label =
      title.trim() ||
      (chosenSubject ? `Study session: ${chosenSubject.subject}` : 'Study check-in');

    onAddReminder({
      title: label,
      subjectId: chosenSubject?.id || '',
      subjectName: chosenSubject?.subject || 'General',
      triggerAtISO: triggerDate.toISOString(),
      soundId,
    });

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    setTitle('');
    const nextDefaults = getDefaultReminderDateTime();
    setDate(nextDefaults.date);
    setTime(nextDefaults.time);
  };

  const activeCount = reminders.filter((r) => r.enabled && !r.fired).length;

  return (
    <section className="atelier-panel" id="reminders-section" aria-labelledby="reminders-heading">
      <div className="panel-head">
        <div>
          <p className="section-eyebrow">
            <AlarmClock size={13} />
            <span>Gentle Chimes &amp; Study Alarms</span>
          </p>
          <h2 className="panel-title" id="reminders-heading">
            Reminder <em>&amp; Alarm</em> Studio
          </h2>
        </div>
        <div className="panel-head-right">
          <span className="soft-badge">{activeCount} scheduled</span>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => onTestAlarm(soundId)}
          >
            <Bell size={13} />
            <span>Test Alarm Banner</span>
          </button>
        </div>
      </div>

      <div className="reminder-grid">
        <form className="reminder-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="rem-title">
              Reminder Note
            </label>
            <input
              id="rem-title"
              type="text"
              className="text-input"
              placeholder="e.g., Review Lecture 3 problems with tea…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="rem-subject">
              Linked Subject
            </label>
            <select
              id="rem-subject"
              className="select-input"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              <option value="">General Study Reminder</option>
              {subjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.subject} ({item.finalDateRaw})
                </option>
              ))}
            </select>
          </div>

          <div className="field-row-two">
            <div className="field-group">
              <label className="field-label" htmlFor="rem-date">
                Date
              </label>
              <input
                id="rem-date"
                type="date"
                className="text-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="rem-time">
                Time
              </label>
              <input
                id="rem-time"
                type="time"
                className="text-input"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <div className="sound-label-row">
              <span className="field-label">
                <Music size={12} /> Alarm Sound
              </span>
              <div className="volume-control">
                <Volume2 size={13} />
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={alarmSettings.volume}
                  aria-label="Alarm volume"
                  onChange={(e) =>
                    onUpdateAlarmSettings({
                      ...alarmSettings,
                      volume: Number(e.target.value),
                    })
                  }
                />
                <span>{Math.round(alarmSettings.volume * 100)}%</span>
              </div>
            </div>

            <div className="sound-chips-grid">
              {ALARM_SOUNDS.map((sound) => {
                const selected = soundId === sound.id;
                const isPreviewing = previewingId === sound.id;
                return (
                  <div
                    key={sound.id}
                    className={`sound-option ${selected ? 'is-selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="sound-select-btn"
                      onClick={() => handleSoundSelect(sound.id)}
                    >
                      <span className="sound-radio" aria-hidden="true" />
                      <span className="sound-copy">
                        <strong>{sound.name}</strong>
                        <small>{sound.mood}</small>
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`sound-preview-btn ${isPreviewing ? 'is-playing' : ''}`}
                      onClick={() => handlePreview(sound.id)}
                      aria-label={`Preview ${sound.name}`}
                      title={`Preview ${sound.name}`}
                    >
                      <Play size={12} fill="currentColor" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="form-alert error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-plum btn-block">
            <Plus size={15} />
            <span>Set Study Reminder</span>
          </button>
        </form>

        <div className="reminder-list-wrap">
          <div className="reminder-list-head">
            <CalendarClock size={14} />
            <span>Saved Alarms</span>
          </div>

          {reminders.length === 0 ? (
            <div className="empty-well">
              <Bell size={22} className="empty-icon" />
              <p className="empty-title">No reminders yet</p>
              <p className="empty-desc">
                Schedule a gentle chime for your morning revision, essay review, or tea break.
              </p>
            </div>
          ) : (
            <ul className="reminder-list">
              {reminders.map((rem) => {
                const sound = ALARM_SOUNDS.find((s) => s.id === rem.soundId) || ALARM_SOUNDS[0];
                const isPast = new Date(rem.triggerAtISO).getTime() <= Date.now();
                return (
                  <li
                    key={rem.id}
                    className={`reminder-item ${!rem.enabled ? 'is-muted' : ''} ${rem.fired ? 'is-fired' : ''}`}
                  >
                    <div className="reminder-item-main">
                      <div className="reminder-item-top">
                        <strong>{rem.title}</strong>
                        <span className={`rem-status-pill ${rem.fired ? 'done' : isPast ? 'past' : 'live'}`}>
                          {rem.fired ? 'Completed' : !rem.enabled ? 'Paused' : isPast ? 'Due' : 'Armed'}
                        </span>
                      </div>
                      <p className="reminder-item-meta">
                        <span>{formatReminderDateTime(rem.triggerAtISO)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rem.subjectName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sound.name}</span>
                      </p>
                    </div>

                    <div className="reminder-item-actions">
                      <button
                        type="button"
                        className="tiny-icon-btn"
                        onClick={() => handlePreview(rem.soundId)}
                        title="Preview alarm sound"
                        aria-label={`Preview sound for ${rem.title}`}
                      >
                        <Play size={13} />
                      </button>
                      <button
                        type="button"
                        className="tiny-icon-btn"
                        onClick={() => onToggleReminder(rem.id)}
                        title={rem.enabled ? 'Pause reminder' : 'Enable reminder'}
                        aria-label={rem.enabled ? 'Pause reminder' : 'Enable reminder'}
                      >
                        {rem.enabled ? <Bell size={13} /> : <BellOff size={13} />}
                      </button>
                      <button
                        type="button"
                        className="tiny-icon-btn danger"
                        onClick={() => onDeleteReminder(rem.id)}
                        title="Delete reminder"
                        aria-label={`Delete ${rem.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
