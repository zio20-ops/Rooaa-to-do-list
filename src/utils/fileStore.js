const DB_NAME = 'roaa_study_planner_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'uploaded_files';

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('subjectId', 'subjectId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open file storage.'));
  });
}

export async function listUploadedFiles() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = Array.isArray(req.result) ? req.result : [];
      rows.sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
      resolve(rows);
    };
    req.onerror = () => reject(req.error || new Error('Failed to list uploaded files.'));
    tx.oncomplete = () => db.close();
  });
}

export async function saveUploadedFile({ subjectId, file, label = '' }) {
  const db = await openDatabase();
  const extMatch = file.name.split('.');
  const ext = extMatch.length > 1 ? extMatch.pop().toUpperCase().slice(0, 6) : 'FILE';
  const arrayBuffer = await file.arrayBuffer();
  const record = {
    id: `upload::${Date.now()}::${Math.random().toString(36).slice(2, 8)}`,
    subjectId,
    name: label.trim() ? `${label.trim()}${file.name.includes('.') ? '.' + file.name.split('.').pop() : ''}` : file.name,
    originalName: file.name,
    ext,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    category: 'Uploaded',
    uploadedAt: new Date().toISOString(),
    data: arrayBuffer,
    isUploaded: true,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () => reject(req.error || new Error('Failed to save uploaded file.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteUploadedFile(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error || new Error('Failed to delete file.'));
    tx.oncomplete = () => db.close();
  });
}

export function createBlobUrlForUploadedFile(record) {
  const blob = new Blob([record.data], { type: record.mimeType || 'application/octet-stream' });
  return URL.createObjectURL(blob);
}
