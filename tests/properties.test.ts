/**
 * Randomized property-based tests for logX+ core domain logic.
 *
 * Git bug-history audit:
 *   The repository history contains 3 commits (54dc170, 71b1803, a23cb5d) and
 *   0 bug-fix commits. These properties cover the core domain invariants and
 *   two latent bugs discovered during overhaul:
 *   1. Non-array JSON in localStorage crashing saveLogEntry/getLogHistory.
 *   2. Negative/NaN counts and duplicate categories distorting ErrorChart totals.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LOG_HISTORY_KEY,
  MAX_HISTORY_SIZE,
  clearLogHistory,
  findRelevantContext,
  getLogHistory,
  resetHistoryCache,
  saveLogEntry,
} from '../services/vectorDBService.ts';
import { aggregateErrorBreakdown, sortRootCauseChain } from '../services/analysisUtils.ts';
import { buildChatContents } from '../services/geminiService.ts';
import { createReportHash } from '../services/solanaService.ts';
import type { AnalysisResult, Message } from '../types.ts';

// Deterministic Mulberry32 PRNG for reproducible property testing
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setupMockStorage() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, val: string) {
      map.set(key, String(val));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = storage;
  resetHistoryCache();
  return storage;
}

function makeResult(summary: string, recText: string): AnalysisResult {
  return {
    summary,
    root_cause_chain: [{ step: 1, description: 'Trigger', type: 'Event' }],
    error_breakdown: [{ category: 'Timeout', count: 1 }],
    recommendations: [{ id: 1, text: recText, is_critical: false }],
  };
}

test('property: vectorDB history capacity bound, recency, and cache/storage equivalence', () => {
  const storage = setupMockStorage();
  const rng = makeRng(0x10a1);
  let expectedCount = 0;
  let lastSummary: string | null = null;
  let lastRec: string | null = null;

  for (let op = 0; op < 200; op++) {
    const roll = rng();
    if (roll < 0.72) {
      const summary = `Incident-${op}-${Math.floor(rng() * 10000)}`;
      const rec = `Fix-${op}`;
      saveLogEntry(`log-line-${op}`, makeResult(summary, rec));
      expectedCount = Math.min(MAX_HISTORY_SIZE, expectedCount + 1);
      lastSummary = summary;
      lastRec = rec;
    } else if (roll < 0.86) {
      // Force cold reload from localStorage and verify cache equivalence
      const warmHistory = getLogHistory();
      const warmCtx = findRelevantContext('query');
      resetHistoryCache();
      const coldHistory = getLogHistory();
      const coldCtx = findRelevantContext('query');
      assert.equal(coldHistory.length, warmHistory.length);
      assert.equal(coldCtx, warmCtx);
    } else {
      clearLogHistory();
      expectedCount = 0;
      lastSummary = null;
      lastRec = null;
      assert.equal(storage.getItem(LOG_HISTORY_KEY), null);
    }

    const hist = getLogHistory();
    assert.ok(hist.length >= 0 && hist.length <= MAX_HISTORY_SIZE);
    assert.equal(hist.length, expectedCount);

    const ctx = findRelevantContext('any-log');
    if (expectedCount === 0) {
      assert.equal(ctx, undefined);
    } else {
      assert.equal(typeof ctx, 'string');
      assert.equal(hist[0].analysisResult.summary, lastSummary);
      assert.ok(ctx!.includes(lastSummary!));
      assert.ok(ctx!.includes(lastRec!));
    }
  }
});

test('property: vectorDB gracefully handles corrupted or non-array localStorage payloads', () => {
  const storage = setupMockStorage();
  const badPayloads = ['{}', 'null', '42', '"hello"', 'true', '{invalid json', ''];

  for (const payload of badPayloads) {
    storage.setItem(LOG_HISTORY_KEY, payload);
    resetHistoryCache();
    assert.deepEqual(getLogHistory(), []);
    assert.equal(findRelevantContext('probe'), undefined);

    // Subsequent save must succeed without throwing
    saveLogEntry('recovery log', makeResult('Recovered', 'Verify'));
    assert.equal(getLogHistory().length, 1);
    assert.ok(findRelevantContext('probe')?.includes('Recovered'));
  }
});

test('property: aggregateErrorBreakdown conserves valid counts, deduplicates, and stays non-negative', () => {
  const rng = makeRng(0x20b2);
  const categories = ['DB Timeout', 'Auth Error', 'HTTP 503', 'OOM', 'Disk Full'];

  for (let trial = 0; trial < 150; trial++) {
    const len = Math.floor(rng() * 25);
    const raw: AnalysisResult['error_breakdown'] = [];
    let expectedTotal = 0;

    for (let i = 0; i < len; i++) {
      const cat = categories[Math.floor(rng() * categories.length)];
      const kind = rng();
      let count: number;
      if (kind < 0.7) {
        count = Math.floor(rng() * 50);
      } else if (kind < 0.85) {
        count = -Math.floor(rng() * 20) - 1;
      } else if (kind < 0.93) {
        count = Number.NaN;
      } else {
        count = Number.POSITIVE_INFINITY;
      }
      raw.push({ category: cat, count });
      if (Number.isFinite(count) && count > 0) {
        expectedTotal += Math.trunc(count);
      }
    }

    const { chartData, totalErrors } = aggregateErrorBreakdown(raw);

    // Unique category names
    const uniqueNames = new Set(chartData.map((d) => d.name));
    assert.equal(uniqueNames.size, chartData.length);

    // Non-negative integer values & exact sum conservation
    let sum = 0;
    for (const datum of chartData) {
      assert.ok(Number.isInteger(datum.value) && datum.value >= 0);
      sum += datum.value;
    }
    assert.equal(sum, totalErrors);
    assert.equal(totalErrors, expectedTotal);

    // Monotonicity: adding a positive error count increases totalErrors by exact delta
    const delta = 1 + Math.floor(rng() * 10);
    const augmented = aggregateErrorBreakdown([...raw, { category: 'New Cat', count: delta }]);
    assert.equal(augmented.totalErrors, totalErrors + delta);
  }
});

test('property: sortRootCauseChain is monotonic, length-preserving, idempotent, and non-mutating', () => {
  const rng = makeRng(0x30c3);
  const types: AnalysisResult['root_cause_chain'][number]['type'][] = [
    'Event',
    'Process',
    'Condition',
    'RootCause',
  ];

  for (let trial = 0; trial < 150; trial++) {
    const len = Math.floor(rng() * 30);
    const input: AnalysisResult['root_cause_chain'] = Array.from({ length: len }, (_, i) => ({
      step: Math.floor(rng() * 40) - 10,
      description: `step-${i}`,
      type: types[Math.floor(rng() * types.length)],
    }));
    const snapshot = input.map((item) => ({ ...item }));

    const sorted = sortRootCauseChain(input);

    // Non-mutation of input
    assert.deepEqual(input, snapshot);

    // Length preservation
    assert.equal(sorted.length, input.length);

    // Non-decreasing step order
    for (let i = 1; i < sorted.length; i++) {
      assert.ok(sorted[i - 1].step <= sorted[i].step);
    }

    // Idempotence
    assert.deepEqual(sortRootCauseChain(sorted), sorted);
  }
});

test('property: buildChatContents preserves roles, never mutates input, and augments only last user message', () => {
  const rng = makeRng(0x40d4);

  for (let trial = 0; trial < 120; trial++) {
    const len = Math.floor(rng() * 20);
    const history: Message[] = Array.from({ length: len }, (_, i) => ({
      role: rng() < 0.5 ? 'user' : 'model',
      text: `msg-${trial}-${i}-${Math.floor(rng() * 9999)}`,
    }));
    const snapshot = history.map((m) => ({ ...m }));
    const context = rng() < 0.7 ? `ctx-${trial}` : undefined;

    const contents = buildChatContents(history, context);

    // Non-mutation & length preservation
    assert.deepEqual(history, snapshot);
    assert.equal(contents.length, history.length);

    for (let i = 0; i < len; i++) {
      assert.equal(contents[i].role, history[i].role);
      const outText = contents[i].parts[0].text;
      const shouldAugment = Boolean(context) && i === len - 1 && history[i].role === 'user';
      if (shouldAugment) {
        assert.ok(outText.includes(context!));
        assert.ok(outText.includes(history[i].text));
      } else {
        assert.equal(outText, history[i].text);
      }
    }
  }
});

test('property: createReportHash is deterministic and outputs 64 lowercase hex chars', async () => {
  const rng = makeRng(0x50e5);
  const seen = new Map<string, string>();

  for (let trial = 0; trial < 60; trial++) {
    const len = Math.floor(rng() * 256);
    let payload = '';
    for (let i = 0; i < len; i++) {
      payload += String.fromCharCode(32 + Math.floor(rng() * 95));
    }
    const h1 = await createReportHash(payload);
    const h2 = await createReportHash(payload);

    assert.match(h1, /^[0-9a-f]{64}$/);
    assert.equal(h1, h2);

    const prev = seen.get(h1);
    if (prev !== undefined) {
      assert.equal(prev, payload);
    } else {
      seen.set(h1, payload);
    }
  }
});
