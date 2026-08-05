import type { StoredSession } from '../types';
import { logger } from './logger';

const STORAGE_KEY = 'b2b-roi-session-v1';
const DB_NAME = 'b2b-roi-db';
const STORE_NAME = 'sessions';

/** Сохранение сессии в LocalStorage */
export function saveSession(session: StoredSession): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    logger.warn('Не удалось сохранить сессию в LocalStorage', error);
  }
}

/** Чтение сессии из LocalStorage */
export function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch (error) {
    logger.warn('Не удалось прочитать сессию из LocalStorage', error);
    return null;
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    logger.warn('Не удалось очистить сессию', error);
  }
}

/** IndexedDB: сохранение снимка отчёта (для офлайн-доступа) */
export async function saveReportBlob(id: string, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put({ id, blob, createdAt: new Date().toISOString() });
    request.onsuccess = () => resolve();
    request.onerror = () => {
      logger.error('Ошибка записи отчёта в IndexedDB', request.error);
      reject(new Error('Не удалось сохранить отчёт локально'));
    };
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      logger.error('Не удалось открыть IndexedDB', request.error);
      reject(new Error('Локальное хранилище недоступно'));
    };
  });
}

/** Кодирование ответов в URL hash для шаринга */
export function encodeAnswersToHash(answers: Record<string, unknown>): void {
  try {
    const json = JSON.stringify(answers);
    const encoded = btoa(unescape(encodeURIComponent(json)));
    history.replaceState(null, '', `#данные=${encoded}`);
  } catch (error) {
    logger.warn('Не удалось записать данные в URL', error);
  }
}

export function decodeAnswersFromHash(): Record<string, unknown> | null {
  try {
    const hash = window.location.hash;
    const match = hash.match(/#данные=([^&]+)/);
    if (!match?.[1]) return null;
    const json = decodeURIComponent(escape(atob(match[1])));
    return JSON.parse(json) as Record<string, unknown>;
  } catch (error) {
    logger.warn('Не удалось прочитать данные из URL', error);
    return null;
  }
}
