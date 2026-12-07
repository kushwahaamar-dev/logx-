import { performance } from 'node:perf_hooks';

// In-memory localStorage shim matching browser string-storage semantics
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  get length() {
    return store.size;
  },
  clear() {
    store.clear();
  },
  getItem(key: string) {
    const val = store.get(key);
    // Simulate browser returning a fresh string copy from storage
    return val === undefined ? null : String(val);
  },
  key(index: number) {
    return Array.from(store.keys())[index] ?? null;
  },
  removeItem(key: string) {
    store.delete(key);
  },
  setItem(key: string, value: string) {
    store.set(key, String(value));
  },
};

process.env.API_KEY = process.env.API_KEY || 'benchmark-dummy-key';

const vectorDB = await import('../services/vectorDBService.ts');
const solana = await import('../services/solanaService.ts');
const gemini = await import('../services/geminiService.ts');

import type { AnalysisResult, Message } from '../types.ts';

function makeSampleResult(i: number): AnalysisResult {
  return {
    summary: `Database timeout cascade in service shard-${i % 8} after connection pool exhaustion.`,
    root_cause_chain: [
      { step: 1, description: 'Traffic spike hits API gateway', type: 'Event' },
      { step: 2, description: 'Connection pool reaches 95/100', type: 'Condition' },
      { step: 3, description: 'Worker retries amplify load', type: 'Process' },
      { step: 4, description: 'Unbounded retry loop exhausts orders_db pool', type: 'RootCause' },
    ],
    error_breakdown: [
      { category: 'Database Timeout', count: 12 + (i % 5) },
      { category: 'HTTP 503', count: 4 + (i % 3) },
      { category: 'Job Failure', count: 1 },
    ],
    recommendations: [
      { id: 1, text: 'Add exponential backoff with jitter to DB retries', is_critical: true },
      { id: 2, text: 'Increase pool size and set statement_timeout', is_critical: false },
    ],
  };
}

function makeSampleLog(i: number): string {
  const lines: string[] = [];
  for (let l = 0; l < 60; l++) {
    lines.push(
      `[2026-08-15 10:00:${String(l % 60).padStart(2, '0')}] ERROR: Failed to connect to orders_db shard-${i} attempt=${l} timeout=5000ms`
    );
  }
  return lines.join('\n');
}

function summarize(timesMs: number[]) {
  const sorted = [...timesMs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return { median, min, max, p95 };
}

async function bench(name: string, trials: number, iterations: number, fn: () => void | Promise<void>) {
  // Warmup
  for (let w = 0; w < 2; w++) {
    await fn();
  }
  const times: number[] = [];
  for (let t = 0; t < trials; t++) {
    const start = performance.now();
    await fn();
    times.push(performance.now() - start);
  }
  const stats = summarize(times);
  console.log(
    `${name}: median=${stats.median.toFixed(3)}ms (min=${stats.min.toFixed(3)}ms, p95=${stats.p95.toFixed(3)}ms, max=${stats.max.toFixed(3)}ms) [${trials} trials x ${iterations} ops]`
  );
  return stats;
}

// Seed 50 full entries into vectorDB
vectorDB.clearLogHistory();
for (let i = 0; i < 50; i++) {
  vectorDB.saveLogEntry(makeSampleLog(i), makeSampleResult(i));
}

const TRIALS = 15;

// 1. findRelevantContext hot path
await bench('findRelevantContext (50 entries)', TRIALS, 200, () => {
  let sink = 0;
  for (let i = 0; i < 200; i++) {
    const ctx = vectorDB.findRelevantContext('database timeout orders_db');
    if (ctx) sink += ctx.length;
  }
  if (sink === 0) throw new Error('unexpected empty context');
});

// 2. saveLogEntry hot path
const sampleLog = makeSampleLog(99);
const sampleRes = makeSampleResult(99);
await bench('saveLogEntry (at cap=50)', TRIALS, 50, () => {
  for (let i = 0; i < 50; i++) {
    vectorDB.saveLogEntry(sampleLog, sampleRes);
  }
});

// 3. Chat contents preparation hot path
const chatHistory: Message[] = Array.from({ length: 40 }, (_, i) => ({
  role: i % 2 === 0 ? 'user' : 'model',
  text: `Message ${i}: ` + 'Detailed stack trace and remediation steps for database timeout. '.repeat(40),
}));
const contextStr = 'Incident Summary: DB timeout\nRecommendations: Add exponential backoff';

const buildChatContentsFn =
  typeof (gemini as Record<string, unknown>).buildChatContents === 'function'
    ? ((gemini as Record<string, unknown>).buildChatContents as (h: Message[], c?: string) => unknown[])
    : (history: Message[], context?: string) => {
        // Exact baseline implementation from services/geminiService.ts lines 113-135
        const contents = JSON.parse(JSON.stringify(history)).map((msg: Message) => ({
          role: msg.role,
          parts: [{ text: msg.text }],
        }));
        if (context && contents.length > 0) {
          const lastMessage = contents[contents.length - 1];
          if (lastMessage.role === 'user') {
            const originalUserText = lastMessage.parts[0].text;
            lastMessage.parts[0].text = `\nBased on the following historical context, please answer the user's question.\n---\nRETRIEVED CONTEXT:\n${context}\n---\nUSER'S QUESTION: "${originalUserText}"\n`;
          }
        }
        return contents;
      };

await bench('buildChatContents (40 msgs)', TRIALS, 500, () => {
  let sink = 0;
  for (let i = 0; i < 500; i++) {
    const c = buildChatContentsFn(chatHistory, contextStr);
    sink += c.length;
  }
  if (sink === 0) throw new Error('unexpected empty contents');
});

// 4. createReportHash hot path
const reportPayload = JSON.stringify({
  ...sampleRes,
  extra: 'x'.repeat(32768),
});
await bench('createReportHash (32KB)', TRIALS, 200, async () => {
  let sink = 0;
  for (let i = 0; i < 200; i++) {
    const h = await solana.createReportHash(reportPayload);
    sink += h.length;
  }
  if (sink === 0) throw new Error('unexpected empty hash');
});
