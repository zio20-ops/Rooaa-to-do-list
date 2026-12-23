import { STORAGE_KEYS } from '../data/schedule';

export const SYNC_CHANNEL_NAME = 'roaa_study_planner_sync_v1';
export const DEFAULT_SYNC_KEY = 'roaa-winter-2027';

export const SUPABASE_SETUP_SQL = `create table if not exists public.roaa_planner_state (
  sync_key text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.roaa_planner_state enable row level security;

create policy "roaa_planner_read"
  on public.roaa_planner_state for select
  using (true);

create policy "roaa_planner_write"
  on public.roaa_planner_state for insert
  with check (true);

create policy "roaa_planner_update"
  on public.roaa_planner_state for update
  using (true)
  with check (true);`;

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function getDefaultCloudConfig() {
  const envUrl = normalizeUrl(import.meta.env.VITE_SUPABASE_URL || '');
  const envAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const envSyncKey = String(import.meta.env.VITE_SYNC_KEY || DEFAULT_SYNC_KEY).trim() || DEFAULT_SYNC_KEY;

  return {
    supabaseUrl: envUrl,
    supabaseAnonKey: envAnonKey,
    syncKey: envSyncKey,
    fromEnv: Boolean(envUrl && envAnonKey),
  };
}

export function loadCloudConfig() {
  const defaults = getDefaultCloudConfig();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.syncConfig);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const supabaseUrl = normalizeUrl(parsed?.supabaseUrl || defaults.supabaseUrl);
    const supabaseAnonKey = String(parsed?.supabaseAnonKey || defaults.supabaseAnonKey || '').trim();
    const syncKey = String(parsed?.syncKey || defaults.syncKey || DEFAULT_SYNC_KEY).trim() || DEFAULT_SYNC_KEY;
    return {
      supabaseUrl,
      supabaseAnonKey,
      syncKey,
      fromEnv: !parsed?.supabaseUrl && defaults.fromEnv,
    };
  } catch {
    return defaults;
  }
}

export function saveCloudConfig(config) {
  const clean = {
    supabaseUrl: normalizeUrl(config?.supabaseUrl),
    supabaseAnonKey: String(config?.supabaseAnonKey || '').trim(),
    syncKey: String(config?.syncKey || DEFAULT_SYNC_KEY).trim() || DEFAULT_SYNC_KEY,
  };
  try {
    window.localStorage.setItem(STORAGE_KEYS.syncConfig, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
  return clean;
}

export function clearCloudConfig() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.syncConfig);
  } catch {
    // ignore storage errors
  }
  return getDefaultCloudConfig();
}

export function isCloudConfigured(config) {
  return Boolean(
    config &&
      config.supabaseUrl &&
      /^https?:\/\//i.test(config.supabaseUrl) &&
      config.supabaseAnonKey &&
      config.syncKey
  );
}

export function loadSyncMeta() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.syncMeta);
    if (!raw) {
      return { updatedAt: '', lastSyncedAt: '', pendingPush: false };
    }
    const parsed = JSON.parse(raw);
    return {
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : '',
      lastSyncedAt: typeof parsed?.lastSyncedAt === 'string' ? parsed.lastSyncedAt : '',
      pendingPush: Boolean(parsed?.pendingPush),
    };
  } catch {
    return { updatedAt: '', lastSyncedAt: '', pendingPush: false };
  }
}

export function saveSyncMeta(meta) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.syncMeta, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

function buildHeaders(config) {
  const key = config.supabaseAnonKey;
  const headers = {
    'Content-Type': 'application/json',
    apikey: key,
  };
  // Legacy JWT anon keys use Authorization Bearer; modern sb_publishable_ keys authenticate via apikey.
  if (key && key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export async function pullCloudState(config) {
  if (!isCloudConfigured(config)) {
    return { found: false, payload: null, updatedAt: '' };
  }
  const url = `${config.supabaseUrl}/rest/v1/roaa_planner_state?sync_key=eq.${encodeURIComponent(
    config.syncKey
  )}&select=payload,updated_at`;

  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(config),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `Cloud pull failed (${response.status})${text ? `: ${text.slice(0, 120)}` : ''}`
    );
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return { found: false, payload: null, updatedAt: '' };
  }

  const row = rows[0];
  return {
    found: true,
    payload: row.payload && typeof row.payload === 'object' ? row.payload : null,
    updatedAt: row.updated_at || row.payload?.updatedAt || '',
  };
}

export async function pushCloudState(config, payload, options = {}) {
  if (!isCloudConfigured(config)) return null;
  const updatedAt = payload.updatedAt || new Date().toISOString();
  const url = `${config.supabaseUrl}/rest/v1/roaa_planner_state?on_conflict=sync_key`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...buildHeaders(config),
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify([
      {
        sync_key: config.syncKey,
        payload: { ...payload, updatedAt },
        updated_at: updatedAt,
      },
    ]),
    keepalive: Boolean(options.keepalive),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `Cloud save failed (${response.status})${text ? `: ${text.slice(0, 120)}` : ''}`
    );
  }

  return { updatedAt };
}

export function createSyncChannel() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  try {
    return new BroadcastChannel(SYNC_CHANNEL_NAME);
  } catch {
    return null;
  }
}

export function downloadBackupFile(snapshot) {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `roaa-study-planner-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function parseBackupFile(rawText) {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('This file does not look like a valid Roaa backup.');
  }
  if (!Array.isArray(parsed.schedule)) {
    throw new Error('Backup is missing the study schedule.');
  }
  return {
    schedule: parsed.schedule,
    ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
    reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
    alarmSettings:
      parsed.alarmSettings && typeof parsed.alarmSettings === 'object'
        ? parsed.alarmSettings
        : null,
    passwordHash: typeof parsed.passwordHash === 'string' ? parsed.passwordHash : '',
    updatedAt: parsed.updatedAt || new Date().toISOString(),
  };
}
