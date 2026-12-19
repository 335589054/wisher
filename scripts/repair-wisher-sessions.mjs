import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib';

const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh');
const STATE_PATH = join(DSH_HOME, 'wisher-state.json');
const SESSIONS_ROOT = join(DSH_HOME, 'sessions');

const TURN_SCOPED_TYPES = new Set(['turn/start', 'turn/end', 'step/start', 'step/end']);

function findSessionFile(sessionId) {
  if (!existsSync(SESSIONS_ROOT)) return null;
  for (const wsDir of readdirSync(SESSIONS_ROOT)) {
    const candidate = join(SESSIONS_ROOT, wsDir, sessionId, 'session.v4.jsonl.zstd');
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function validateTurnSequence(events) {
  let openTurn = null;
  let nextTurn = 1;
  for (const ev of events) {
    if (ev.type === 'turn/start') {
      if (openTurn !== null || ev.data?.turn !== nextTurn) {
        return { ok: false, reason: `turn/start turn=${ev.data?.turn} expected=${nextTurn} openTurn=${openTurn}` };
      }
      openTurn = nextTurn;
    } else if (ev.type === 'turn/end') {
      if (openTurn === null || ev.data?.turn !== openTurn) {
        return { ok: false, reason: `turn/end turn=${ev.data?.turn} openTurn=${openTurn}` };
      }
      openTurn = null;
      nextTurn += 1;
    }
  }
  return { ok: true, nextTurn };
}

function run() {
  if (!existsSync(STATE_PATH)) {
    console.log(`[repair] No wisher-state.json found at ${STATE_PATH}; nothing to repair.`);
    return;
  }

  const state = JSON.parse(readFileSync(STATE_PATH, 'utf8'));
  const sessionIds = Object.keys(state.sessions ?? {});
  let repairedCount = 0;
  let alreadyValidCount = 0;
  let missingCount = 0;

  for (const sid of sessionIds) {
    const file = findSessionFile(sid);
    if (!file) {
      missingCount += 1;
      console.log(`[skip] ${sid}: session.v4.jsonl.zstd not found`);
      continue;
    }

    const rawText = zstdDecompressSync(readFileSync(file)).toString('utf8').trim();
    const events = rawText
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));

    const firstTurnStart = events.find((e) => e.type === 'turn/start');
    if (firstTurnStart && firstTurnStart.data && firstTurnStart.data.turn === 0) {
      for (const ev of events) {
        if (TURN_SCOPED_TYPES.has(ev.type) && ev.data && typeof ev.data.turn === 'number') {
          ev.data.turn += 1;
        }
      }
      const check = validateTurnSequence(events);
      if (!check.ok) {
        throw new Error(`Validation failed after repair for ${sid}: ${check.reason}`);
      }
      const nextJsonl = events.map((e) => JSON.stringify(e)).join('\n') + '\n';
      const compressed = zstdCompressSync(Buffer.from(nextJsonl, 'utf8'));
      const tmpPath = join(dirname(file), `session.v4.jsonl.zstd.${process.pid}.tmp`);
      writeFileSync(tmpPath, compressed);
      renameSync(tmpPath, file);
      repairedCount += 1;
      console.log(`[repaired] ${sid} (${events.length} events, nextTurn=${check.nextTurn})`);
    } else {
      const check = validateTurnSequence(events);
      if (!check.ok) {
        throw new Error(`Existing session ${sid} failed validation: ${check.reason}`);
      }
      alreadyValidCount += 1;
      console.log(`[ok] ${sid} (already valid, nextTurn=${check.nextTurn})`);
    }
  }

  console.log(
    `[done] repaired=${repairedCount}, alreadyValid=${alreadyValidCount}, missing=${missingCount}, total=${sessionIds.length}`,
  );
}

run();
