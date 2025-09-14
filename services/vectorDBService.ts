import { LogEntry, AnalysisResult } from '../types';

const LOG_HISTORY_KEY = 'logXPlusHistory';

/**
 * Retrieves all stored log entries from localStorage.
 * @returns An array of LogEntry objects.
 */
const getLogHistory = (): LogEntry[] => {
  try {
    const historyJson = localStorage.getItem(LOG_HISTORY_KEY);
    return historyJson ? JSON.parse(historyJson) : [];
  } catch (error) {
    console.error("Failed to parse log history from localStorage:", error);
    return [];
  }
};

/**
 * Saves a new log analysis entry to localStorage.
 * @param logContent The original log content.
 * @param analysisResult The analysis result from the AI model.
 */
export const saveLogEntry = (logContent: string, analysisResult: AnalysisResult): void => {
  const history = getLogHistory();
  const newEntry: LogEntry = {
    id: new Date().toISOString() + '-' + Math.random().toString(36).substring(2, 9),
    timestamp: new Date().toISOString(),
    logContent,
    analysisResult,
  };

  // Keep history to a reasonable size, e.g., last 50 entries
  const updatedHistory = [newEntry, ...history].slice(0, 50);

  try {
    localStorage.setItem(LOG_HISTORY_KEY, JSON.stringify(updatedHistory));
  } catch (error) {
    console.error("Failed to save log entry to localStorage:", error);
  }
};

/**
 * Finds relevant context from past log entries.
 * This is a simplified simulation of a vector search.
 * It returns the summary and recommendations of the most recent incident as context.
 * @param _logContent The current log content (unused in this simple simulation, but kept for API consistency).
 * @returns A string containing context from past incidents, or undefined if none exists.
 */
export const findRelevantContext = (_logContent: string): string | undefined => {
  const history = getLogHistory();

  if (history.length === 0) {
    return undefined;
  }

  // For this simulation, we'll just take the summary of the most recent entry.
  // A more complex implementation could search for similar logs.
  const mostRecentEntry = history[0];
  const context = `
    Incident Summary: ${mostRecentEntry.analysisResult.summary}
    Recommendations Given: ${mostRecentEntry.analysisResult.recommendations.map(r => r.text).join(', ')}
  `;

  return context;
};

/**
 * Clears all log analysis history from localStorage.
 */
export const clearLogHistory = (): void => {
  try {
    localStorage.removeItem(LOG_HISTORY_KEY);
  } catch (error) {
    console.error("Failed to clear log history from localStorage:", error);
  }
};
