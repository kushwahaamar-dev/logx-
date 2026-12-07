import type { LogEntry, AnalysisResult } from '../types';

export const LOG_HISTORY_KEY = 'logXPlusHistory';
export const MAX_HISTORY_SIZE = 50;

let cachedHistory: LogEntry[] | null = null;
let cachedContext: string | undefined;

const formatContext = (entry: LogEntry): string => `
    Incident Summary: ${entry.analysisResult.summary}
    Recommendations Given: ${entry.analysisResult.recommendations.map((r) => r.text).join(', ')}
  `;

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === LOG_HISTORY_KEY) {
      cachedHistory = null;
      cachedContext = undefined;
    }
  });
}

export const resetHistoryCache = (): void => {
  cachedHistory = null;
  cachedContext = undefined;
};

export const getLogHistory = (): LogEntry[] => {
  if (cachedHistory !== null) return cachedHistory;
  try {
    const historyJson = localStorage.getItem(LOG_HISTORY_KEY);
    if (!historyJson) {
      cachedHistory = [];
      cachedContext = undefined;
      return cachedHistory;
    }
    const parsed = JSON.parse(historyJson);
    cachedHistory = Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_SIZE) : [];
    cachedContext = cachedHistory.length > 0 ? formatContext(cachedHistory[0]) : undefined;
    return cachedHistory;
  } catch (error) {
    console.error('Failed to parse log history from localStorage:', error);
    cachedHistory = [];
    cachedContext = undefined;
    return cachedHistory;
  }
};

export const saveLogEntry = (logContent: string, analysisResult: AnalysisResult): void => {
  const history = getLogHistory();
  const timestamp = new Date().toISOString();
  const newEntry: LogEntry = {
    id: `${timestamp}-${Math.random().toString(36).substring(2, 9)}`,
    timestamp,
    logContent,
    analysisResult,
  };

  const updatedHistory = [newEntry, ...history].slice(0, MAX_HISTORY_SIZE);
  cachedHistory = updatedHistory;
  cachedContext = formatContext(newEntry);

  try {
    localStorage.setItem(LOG_HISTORY_KEY, JSON.stringify(updatedHistory));
  } catch (error) {
    console.error('Failed to save log entry to localStorage:', error);
  }
};

export const findRelevantContext = (_logContent: string): string | undefined => {
  if (cachedHistory === null) getLogHistory();
  return cachedContext;
};

export const clearLogHistory = (): void => {
  cachedHistory = [];
  cachedContext = undefined;
  try {
    localStorage.removeItem(LOG_HISTORY_KEY);
  } catch (error) {
    console.error('Failed to clear log history from localStorage:', error);
  }
};
