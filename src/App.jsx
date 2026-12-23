import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  BellRing,
  CalendarHeart,
  FileUp,
  KeyRound,
  Lock,
  Plus,
  Search,
  Sparkles,
  VolumeX,
} from 'lucide-react';
import ActionLedger from './components/ActionLedger';
import AuthGate from './components/AuthGate';
import { BotanicalSprig, MonogramCrest, RibbonBowDivider } from './components/BotanicalArt';
import ChangePasswordModal from './components/ChangePasswordModal';
import ConfirmModal from './components/ConfirmModal';
import FileUploaderModal from './components/FileUploaderModal';
import ReminderPanel from './components/ReminderPanel';
import RibbonTimeline from './components/RibbonTimeline';
import SubjectCard from './components/SubjectCard';
import TaskModal from './components/TaskModal';
import Toast from './components/Toast';
import { INITIAL_SCHEDULE, STORAGE_KEYS } from './data/schedule';
import { SUBJECT_FILES } from './data/subjectFiles';
import { ALARM_SOUNDS, startLoopingAlarm, stopLoopingAlarm } from './utils/alarmAudio';
import { getStoredPasswordHash, hashPassword, savePasswordHash } from './utils/auth';
import {
  daysUntil,
  formatCountdownLabel,
  formatPrettyDateWithWeekday,
  getGreetingForRoaa,
} from './utils/dates';
import { deleteUploadedFile, listUploadedFiles, saveUploadedFile } from './utils/fileStore';

function readJsonStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [passwordHash, setPasswordHash] = useState(() => getStoredPasswordHash());
  const [isUnlocked, setIsUnlocked] = useState(false);

  const [schedule, setSchedule] = useState(() => {
    const stored = readJsonStorage(STORAGE_KEYS.schedule, null);
    return Array.isArray(stored) && stored.length > 0 ? stored : INITIAL_SCHEDULE;
  });

  const [ledger, setLedger] = useState(() => {
    const stored = readJsonStorage(STORAGE_KEYS.ledger, null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    return [
      {
        id: 'welcome-entry',
        timestamp: new Date().toISOString(),
        group: 'tasks',
        action: 'Planner Ready',
        subject: "Roaa's Winter Finals",
        detail: 'Six subjects and 67 study files have been arranged neatly for you.',
      },
    ];
  });

  const [reminders, setReminders] = useState(() => {
    const stored = readJsonStorage(STORAGE_KEYS.reminders, null);
    return Array.isArray(stored) ? stored : [];
  });

  const [alarmSettings, setAlarmSettings] = useState(() => {
    const stored = readJsonStorage(STORAGE_KEYS.alarmSettings, null);
    return stored && typeof stored === 'object'
      ? {
          soundId: stored.soundId || ALARM_SOUNDS[0].id,
          volume: typeof stored.volume === 'number' ? stored.volume : 0.75,
        }
      : { soundId: ALARM_SOUNDS[0].id, volume: 0.75 };
  });

  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('date');

  const [taskModal, setTaskModal] = useState(null); // { mode: 'add'|'edit', task? }
  const [uploadModalSubject, setUploadModalSubject] = useState(null); // string | null
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [ringingAlarm, setRingingAlarm] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, tone = 'rose') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const appendLedger = useCallback((group, action, subject, detail) => {
    const entry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      group,
      action,
      subject,
      detail,
    };
    setLedger((prev) => [entry, ...prev].slice(0, 150));
  }, []);

  // Persist schedule, ledger, reminders, and alarm preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(schedule));
    } catch {
      // ignore quota errors
    }
  }, [schedule]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ledger, JSON.stringify(ledger));
    } catch {
      // ignore quota errors
    }
  }, [ledger]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
    } catch {
      // ignore quota errors
    }
  }, [reminders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.alarmSettings, JSON.stringify(alarmSettings));
    } catch {
      // ignore quota errors
    }
  }, [alarmSettings]);

  // Load IndexedDB uploaded files once unlocked
  useEffect(() => {
    let active = true;
    listUploadedFiles()
      .then((records) => {
        if (active) setUploadedFiles(records);
      })
      .catch(() => {
        // IndexedDB unavailable in restricted environments
      });
    return () => {
      active = false;
    };
  }, []);

  // Monitor scheduled reminders every second
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      const due = reminders.find(
        (r) => r.enabled && !r.fired && new Date(r.triggerAtISO).getTime() <= now
      );
      if (!due) return;

      setReminders((prev) =>
        prev.map((item) => (item.id === due.id ? { ...item, fired: true } : item))
      );
      setRingingAlarm({
        id: due.id,
        title: due.title,
        subjectName: due.subjectName || 'Study Reminder',
        soundId: due.soundId || alarmSettings.soundId,
      });
      startLoopingAlarm(due.soundId || alarmSettings.soundId, alarmSettings.volume);
      appendLedger('alarms', 'Alarm Ringing', due.subjectName || 'General', due.title);

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification("Roaa's Study Planner", {
            body: due.title,
          });
        } catch {
          // ignore notification errors
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [reminders, alarmSettings.soundId, alarmSettings.volume, appendLedger]);

  // Clean up looping alarm on unmount
  useEffect(() => () => stopLoopingAlarm(), []);

  // Merge built-in 67 study files + IndexedDB uploaded files per subject
  const filesBySubject = useMemo(() => {
    const map = {};
    Object.keys(SUBJECT_FILES).forEach((id) => {
      map[id] = [...SUBJECT_FILES[id]];
    });
    uploadedFiles.forEach((record) => {
      const key = record.subjectId;
      if (!map[key]) map[key] = [];
      map[key] = [record, ...map[key]];
    });
    return map;
  }, [uploadedFiles]);

  const totalBuiltInFiles = useMemo(
    () => Object.values(SUBJECT_FILES).reduce((sum, list) => sum + list.length, 0),
    []
  );
  const totalFilesCount = totalBuiltInFiles + uploadedFiles.length;

  // Derived stats
  const stats = useMemo(() => {
    const total = schedule.length;
    const doneCount = schedule.filter((s) => s.done).length;
    const totalCheckpoints = total * 2;
    const doneCheckpoints = schedule.reduce(
      (sum, s) => sum + (s.day1Done ? 1 : 0) + (s.day2Done ? 1 : 0),
      0
    );
    // Weighted smooth progress: 60% subject completion + 40% checkpoints
    const pct = total
      ? Math.round((doneCount / total) * 60 + (doneCheckpoints / totalCheckpoints) * 40)
      : 0;
    const sortedUpcoming = [...schedule]
      .filter((s) => !s.done)
      .sort((a, b) => (a.finalDateISO || '9999').localeCompare(b.finalDateISO || '9999'));
    const nextExam = sortedUpcoming[0] || null;
    return {
      total,
      doneCount,
      pendingCount: total - doneCount,
      totalCheckpoints,
      doneCheckpoints,
      pct,
      nextExam,
    };
  }, [schedule]);

  const timelineSubjects = useMemo(
    () => [...schedule].sort((a, b) => (a.finalDateISO || '9999').localeCompare(b.finalDateISO || '9999')),
    [schedule]
  );

  const visibleSchedule = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = schedule.filter((item) => {
      if (statusFilter === 'done' && !item.done) return false;
      if (statusFilter === 'todo' && item.done) return false;
      if (statusFilter === 'upcoming') {
        const d = daysUntil(item.finalDateISO);
        if (item.done || (d !== null && d < 0)) return false;
      }
      if (q) {
        const hitSubject = item.subject.toLowerCase().includes(q);
        const hitNote = (item.note || '').toLowerCase().includes(q);
        const hitDate = (item.finalDateRaw || '').toLowerCase().includes(q);
        return hitSubject || hitNote || hitDate;
      }
      return true;
    });

    if (sortMode === 'date') {
      return [...list].sort((a, b) => (a.finalDateISO || '9999').localeCompare(b.finalDateISO || '9999'));
    }
    return list;
  }, [schedule, statusFilter, searchQuery, sortMode]);

  // Auth handlers
  const handleSetupPassword = async (password) => {
    const hash = await hashPassword(password);
    savePasswordHash(hash);
    setPasswordHash(hash);
    setIsUnlocked(true);
    appendLedger('tasks', 'Planner Sealed', 'Security', 'Personal password set for Roaa.');
    showToast('Welcome in, Roaa — your private key is set.', 'success');
  };

  const handleVerifyPassword = async (password) => {
    const candidate = await hashPassword(password);
    if (candidate === passwordHash) {
      setIsUnlocked(true);
      showToast('Welcome back, Roaa.', 'rose');
      return true;
    }
    return false;
  };

  const handleChangePassword = async (currentPassword, newPassword) => {
    const candidate = await hashPassword(currentPassword);
    if (candidate !== passwordHash) return false;
    const nextHash = await hashPassword(newPassword);
    savePasswordHash(nextHash);
    setPasswordHash(nextHash);
    appendLedger('tasks', 'Password Updated', 'Security', 'Access key was changed.');
    showToast('Your password has been updated.', 'success');
    return true;
  };

  const handleLockNow = () => {
    stopLoopingAlarm();
    setRingingAlarm(null);
    setIsUnlocked(false);
  };

  // Schedule handlers
  const handleToggleDay = (id, key) => {
    const target = schedule.find((s) => s.id === id);
    if (!target) return;
    const nextValue = !target[key];
    const dayLabel = key === 'day1Done' ? 'Day 1' : 'Day 2';
    setSchedule((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: nextValue } : item))
    );
    appendLedger(
      'status',
      nextValue ? `${dayLabel} Checked` : `${dayLabel} Unchecked`,
      target.subject,
      nextValue ? `Completed ${dayLabel} study block.` : `Reopened ${dayLabel} study block.`
    );
    showToast(
      nextValue ? `${dayLabel} complete for ${target.subject}` : `${dayLabel} reopened`,
      nextValue ? 'success' : 'info'
    );
  };

  const handleSetDone = (id, nextDone) => {
    const target = schedule.find((s) => s.id === id);
    if (!target || target.done === nextDone) return;
    setSchedule((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: nextDone } : item))
    );
    appendLedger(
      'status',
      nextDone ? 'Submitted Done' : 'Marked Not Done',
      target.subject,
      nextDone ? 'Subject marked finished.' : 'Moved back to active study list.'
    );
    showToast(
      nextDone ? `Lovely work — ${target.subject} marked Done` : `${target.subject} moved to Not Done`,
      nextDone ? 'success' : 'info'
    );
  };

  const handleSaveNote = (id, noteText) => {
    const target = schedule.find((s) => s.id === id);
    if (!target) return;
    setSchedule((prev) =>
      prev.map((item) => (item.id === id ? { ...item, note: noteText } : item))
    );
    appendLedger(
      'tasks',
      'Note Saved',
      target.subject,
      noteText.trim() ? noteText.trim().slice(0, 90) : 'Cleared subject note.'
    );
    showToast(`Saved note for ${target.subject}`, 'success');
  };

  const handleSaveTask = (payload) => {
    if (taskModal?.mode === 'edit' && payload.id) {
      setSchedule((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                subject: payload.subject,
                durationLabel: payload.durationLabel,
                durationDays: payload.durationDays,
                finalDateISO: payload.finalDateISO,
                finalDateRaw: payload.finalDateRaw,
                accent: payload.accent,
                note: payload.note,
              }
            : item
        )
      );
      appendLedger('tasks', 'Task Edited', payload.subject, `${payload.durationLabel} · ${payload.finalDateRaw}`);
      showToast(`Updated ${payload.subject}`, 'success');
      return;
    }

    const nextNum = String(schedule.length + 1).padStart(2, '0');
    const newTask = {
      id: `custom-${Date.now()}`,
      orderLabel: nextNum,
      subject: payload.subject,
      durationLabel: payload.durationLabel,
      durationDays: payload.durationDays,
      finalDateISO: payload.finalDateISO,
      finalDateRaw: payload.finalDateRaw,
      accent: payload.accent || 'rose',
      done: false,
      day1Done: false,
      day2Done: false,
      note: payload.note || '',
    };
    setSchedule((prev) => [...prev, newTask]);
    appendLedger('tasks', 'Task Added', newTask.subject, `${newTask.durationLabel} · ${newTask.finalDateRaw}`);
    showToast(`Added ${newTask.subject} to your schedule`, 'success');
  };

  const requestDeleteTask = (task) => {
    setConfirmState({
      title: `Remove ${task.subject}?`,
      message: 'This will remove the task from your schedule. Your saved ledger history will keep a record.',
      confirmLabel: 'Remove Task',
      onConfirm: () => {
        setSchedule((prev) => prev.filter((item) => item.id !== task.id));
        if (expandedId === task.id) setExpandedId(null);
        appendLedger('tasks', 'Task Deleted', task.subject, `Removed (${task.finalDateRaw}).`);
        showToast(`Removed ${task.subject}`, 'info');
        setConfirmState(null);
      },
    });
  };

  // File uploader handlers
  const handleUploadFiles = async ({ subjectId, files, customLabel }) => {
    const targetSubject = schedule.find((s) => s.id === subjectId);
    const savedRecords = [];
    for (const file of files) {
      const rec = await saveUploadedFile({
        subjectId,
        file,
        label: files.length === 1 ? customLabel : '',
      });
      savedRecords.push(rec);
    }
    setUploadedFiles((prev) => [...savedRecords, ...prev]);
    setExpandedId(subjectId);
    appendLedger(
      'files',
      savedRecords.length > 1 ? `Uploaded ${savedRecords.length} Files` : 'File Uploaded',
      targetSubject?.subject || subjectId,
      savedRecords.map((r) => r.name).join(', ')
    );
    showToast(
      `Saved ${savedRecords.length} ${savedRecords.length === 1 ? 'file' : 'files'} to ${targetSubject?.subject || 'subject'}`,
      'success'
    );
  };

  const requestDeleteUploadedFile = (file) => {
    const targetSubject = schedule.find((s) => s.id === file.subjectId);
    setConfirmState({
      title: 'Delete Uploaded File?',
      message: `Remove "${file.name}" from local browser storage? Built-in course files remain untouched.`,
      confirmLabel: 'Delete File',
      onConfirm: async () => {
        await deleteUploadedFile(file.id);
        setUploadedFiles((prev) => prev.filter((item) => item.id !== file.id));
        appendLedger('files', 'File Deleted', targetSubject?.subject || 'Library', file.name);
        showToast(`Deleted ${file.name}`, 'info');
        setConfirmState(null);
      },
    });
  };

  // Reminder handlers
  const handleAddReminder = (payload) => {
    const newReminder = {
      id: `rem-${Date.now()}`,
      ...payload,
      enabled: true,
      fired: false,
    };
    setReminders((prev) =>
      [...prev, newReminder].sort((a, b) => a.triggerAtISO.localeCompare(b.triggerAtISO))
    );
    appendLedger('alarms', 'Reminder Set', payload.subjectName, payload.title);
    showToast(`Reminder set for ${payload.subjectName}`, 'success');
  };

  const handleToggleReminder = (id) => {
    setReminders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleDeleteReminder = (id) => {
    const target = reminders.find((r) => r.id === id);
    setReminders((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      appendLedger('alarms', 'Reminder Removed', target.subjectName || 'General', target.title);
    }
    showToast('Reminder removed', 'info');
  };

  const handleTestAlarm = (soundId) => {
    setRingingAlarm({
      id: `test-${Date.now()}`,
      title: 'Time for a calm focus session & a sip of tea, Roaa.',
      subjectName: 'Alarm Preview',
      soundId: soundId || alarmSettings.soundId,
    });
    startLoopingAlarm(soundId || alarmSettings.soundId, alarmSettings.volume);
  };

  const handleDismissAlarm = () => {
    stopLoopingAlarm();
    setRingingAlarm(null);
  };

  const handleSnoozeAlarm = () => {
    if (!ringingAlarm) return;
    const snoozeDate = new Date(Date.now() + 5 * 60 * 1000);
    setReminders((prev) =>
      [
        ...prev,
        {
          id: `snooze-${Date.now()}`,
          title: `${ringingAlarm.title} (Snoozed)`,
          subjectName: ringingAlarm.subjectName,
          triggerAtISO: snoozeDate.toISOString(),
          soundId: ringingAlarm.soundId,
          enabled: true,
          fired: false,
        },
      ].sort((a, b) => a.triggerAtISO.localeCompare(b.triggerAtISO))
    );
    appendLedger('alarms', 'Alarm Snoozed', ringingAlarm.subjectName, 'Snoozed for 5 minutes.');
    stopLoopingAlarm();
    setRingingAlarm(null);
    showToast('Snoozed for 5 minutes.', 'info');
  };

  const handleJumpToSubject = (id) => {
    setStatusFilter('all');
    setSearchQuery('');
    setExpandedId(id);
    window.setTimeout(() => {
      const el = document.getElementById(`subject-card-${id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleClearLedger = () => {
    setConfirmState({
      title: 'Clear Action Ledger?',
      message: 'This clears the activity history stored in your browser. Your subjects, notes, files, and alarms remain safe.',
      confirmLabel: 'Clear Ledger',
      onConfirm: () => {
        setLedger([]);
        setConfirmState(null);
        showToast('Action ledger cleared.', 'info');
      },
    });
  };

  if (!isUnlocked) {
    return (
      <>
        <AuthGate
          hasPassword={Boolean(passwordHash)}
          onSetupPassword={handleSetupPassword}
          onVerifyPassword={handleVerifyPassword}
        />
        <Toast toast={toast} />
      </>
    );
  }

  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - stats.pct / 100);
  const nextDays = stats.nextExam ? daysUntil(stats.nextExam.finalDateISO) : null;

  return (
    <div className="app-shell">
      <div className="bg-wash bg-wash-left" aria-hidden="true" />
      <div className="bg-wash bg-wash-right" aria-hidden="true" />

      {ringingAlarm && (
        <div className="ringing-banner" role="alertdialog" aria-live="assertive">
          <div className="ringing-inner">
            <div className="ringing-left">
              <span className="ringing-pulse-icon">
                <BellRing size={20} />
              </span>
              <div>
                <p className="ringing-kicker">{ringingAlarm.subjectName}</p>
                <p className="ringing-title">{ringingAlarm.title}</p>
              </div>
            </div>
            <div className="ringing-actions">
              <button type="button" className="btn btn-soft btn-sm" onClick={handleSnoozeAlarm}>
                Snooze 5 min
              </button>
              <button type="button" className="btn btn-plum btn-sm" onClick={handleDismissAlarm}>
                <VolumeX size={14} />
                <span>Dismiss</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="topbar">
        <div className="topbar-inner">
          <a href="#top" className="brand-mark">
            <MonogramCrest size={40} />
            <div className="brand-copy">
              <span className="brand-name">Roaa&rsquo;s Study Planner</span>
              <span className="brand-sub">Winter Finals · 2026–2027</span>
            </div>
          </a>

          <nav className="topbar-nav" aria-label="Primary sections">
            <a href="#schedule-section" className="nav-pill">Schedule</a>
            <a href="#reminders-section" className="nav-pill">Reminders</a>
            <a href="#ledger-section" className="nav-pill">Ledger</a>
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setShowChangePassword(true)}
            >
              <KeyRound size={14} />
              <span className="hide-xs">Change Password</span>
            </button>
            <button
              type="button"
              className="btn btn-outline-plum btn-sm"
              onClick={handleLockNow}
              title="Lock planner"
            >
              <Lock size={14} />
              <span className="hide-xs">Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="page-container" id="top">
        <section className="hero-spread">
          <BotanicalSprig className="hero-botanical" />

          <div className="hero-copy">
            <p className="hero-greeting">
              <Sparkles size={13} />
              <span>{getGreetingForRoaa()}</span>
            </p>
            <h1 className="hero-title">
              Six subjects, <em>calmly</em> arranged for a bright finish.
            </h1>
            <p className="hero-lead">
              Your personal winter study journal with all 67 lecture files, daily checkpoints, saved notes, and gentle reminders — kept beautifully in one quiet place.
            </p>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-plum"
                onClick={() => setTaskModal({ mode: 'add' })}
              >
                <Plus size={16} />
                <span>Add Study Task</span>
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => setUploadModalSubject(schedule[0]?.id || '')}
              >
                <FileUp size={15} />
                <span>Upload File</span>
              </button>
              <a href="#reminders-section" className="btn btn-ghost-rose">
                <AlarmClock size={15} />
                <span>Reminders</span>
              </a>
            </div>
          </div>

          <aside className="keepsake-card" aria-label="Study progress summary">
            <div className="keepsake-top">
              <div className="ring-wrap">
                <svg viewBox="0 0 128 128" className="progress-ring">
                  <defs>
                    <linearGradient id="rosePlumRing" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#D17D8E" />
                      <stop offset="100%" stopColor="#6E2C47" />
                    </linearGradient>
                  </defs>
                  <circle cx="64" cy="64" r={ringRadius} className="ring-track" />
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    className="ring-fill"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="ring-center">
                  <strong className="ring-pct">{stats.pct}%</strong>
                  <span className="ring-label">Ready</span>
                </div>
              </div>

              <div className="keepsake-metrics">
                <div className="metric-item">
                  <span className="metric-value">
                    {stats.doneCount}
                    <small>/{stats.total}</small>
                  </span>
                  <span className="metric-label">Subjects Done</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">
                    {stats.doneCheckpoints}
                    <small>/{stats.totalCheckpoints}</small>
                  </span>
                  <span className="metric-label">Day Checks</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">{totalFilesCount}</span>
                  <span className="metric-label">Study Files</span>
                </div>
              </div>
            </div>

            {stats.nextExam ? (
              <button
                type="button"
                className="next-exam-ribbon"
                onClick={() => handleJumpToSubject(stats.nextExam.id)}
              >
                <div className="next-exam-left">
                  <CalendarHeart size={16} />
                  <div>
                    <span className="next-exam-eyebrow">Up Next</span>
                    <strong className="next-exam-name">{stats.nextExam.subject}</strong>
                  </div>
                </div>
                <div className="next-exam-right">
                  <span className="next-exam-count">{formatCountdownLabel(nextDays)}</span>
                  <small>{formatPrettyDateWithWeekday(stats.nextExam.finalDateISO)}</small>
                </div>
              </button>
            ) : (
              <div className="next-exam-ribbon all-done">
                <Sparkles size={16} />
                <strong>Every single subject is marked Done — proud of you, Roaa!</strong>
              </div>
            )}
          </aside>
        </section>

        <RibbonTimeline
          subjects={timelineSubjects}
          activeId={expandedId}
          onJumpToSubject={handleJumpToSubject}
        />

        <RibbonBowDivider label="Study Schedule" />

        <section className="schedule-section" id="schedule-section" aria-labelledby="schedule-heading">
          <div className="schedule-header">
            <div>
              <h2 className="section-title" id="schedule-heading">
                Your Finals <em>Checklist</em>
              </h2>
              <p className="section-subtitle">
                Check off Day 1 &amp; Day 2, submit Done / Not Done, write notes, or open any subject&rsquo;s attached files.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-plum btn-sm"
              onClick={() => setTaskModal({ mode: 'add' })}
            >
              <Plus size={14} />
              <span>New Task</span>
            </button>
          </div>

          <div className="schedule-toolbar">
            <div className="filter-pills-group" role="tablist" aria-label="Filter schedule">
              {[
                { id: 'all', label: `All (${schedule.length})` },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'todo', label: `Not Done (${stats.pendingCount})` },
                { id: 'done', label: `Done (${stats.doneCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.id}
                  className={`filter-pill ${statusFilter === tab.id ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="toolbar-right">
              <div className="search-box">
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Search subjects or notes…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search subjects or notes"
                />
              </div>

              <select
                className="sort-select"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value)}
                aria-label="Sort schedule"
              >
                <option value="date">By Final Date</option>
                <option value="custom">Original Order</option>
              </select>
            </div>
          </div>

          {visibleSchedule.length === 0 ? (
            <div className="empty-well">
              <Sparkles size={24} className="empty-icon" />
              <p className="empty-title">No subjects match that view</p>
              <p className="empty-desc">
                Try clearing your search or switching back to &ldquo;All&rdquo;.
              </p>
            </div>
          ) : (
            <div className="subject-stack">
              {visibleSchedule.map((item) => (
                <SubjectCard
                  key={item.id}
                  item={item}
                  files={filesBySubject[item.id] || []}
                  isExpanded={expandedId === item.id}
                  onToggleExpand={(id) => setExpandedId((curr) => (curr === id ? null : id))}
                  onToggleDay={handleToggleDay}
                  onSetDone={handleSetDone}
                  onSaveNote={handleSaveNote}
                  onEdit={(task) => setTaskModal({ mode: 'edit', task })}
                  onDelete={requestDeleteTask}
                  onOpenUpload={(id) => setUploadModalSubject(id)}
                  onDeleteUploadedFile={requestDeleteUploadedFile}
                />
              ))}
            </div>
          )}
        </section>

        <RibbonBowDivider label="Chimes & Journal" />

        <div className="lower-grid">
          <ReminderPanel
            subjects={schedule}
            reminders={reminders}
            alarmSettings={alarmSettings}
            onUpdateAlarmSettings={setAlarmSettings}
            onAddReminder={handleAddReminder}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
            onTestAlarm={handleTestAlarm}
          />

          <ActionLedger entries={ledger} onClear={handleClearLedger} />
        </div>
      </main>

      <footer className="site-footer">
        <MonogramCrest size={28} />
        <p>
          Made thoughtfully for <em>Roaa</em> · Winter Finals 2026–2027 · {totalFilesCount} study files attached locally
        </p>
      </footer>

      {taskModal && (
        <TaskModal
          mode={taskModal.mode}
          initialTask={taskModal.task}
          onClose={() => setTaskModal(null)}
          onSave={handleSaveTask}
        />
      )}

      {uploadModalSubject !== null && (
        <FileUploaderModal
          subjects={schedule}
          defaultSubjectId={uploadModalSubject}
          onClose={() => setUploadModalSubject(null)}
          onUploadFiles={handleUploadFiles}
        />
      )}

      {showChangePassword && (
        <ChangePasswordModal
          onClose={() => setShowChangePassword(false)}
          onChangePassword={handleChangePassword}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onCancel={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}
