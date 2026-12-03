import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'mistakes.db');
const PORT = Number(process.env.PORT || 3456);

const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS pattern_stats (
    pattern_tag TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL DEFAULT 0,
    correct INTEGER NOT NULL DEFAULT 0,
    hints_used INTEGER NOT NULL DEFAULT 0,
    total_response_ms INTEGER NOT NULL DEFAULT 0,
    recent_misses INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS mistakes (
    prompt_key TEXT PRIMARY KEY,
    game TEXT NOT NULL,
    puzzle_type TEXT NOT NULL,
    pattern_tag TEXT NOT NULL,
    question_json TEXT NOT NULL,
    miss_count INTEGER NOT NULL DEFAULT 1,
    resolved INTEGER NOT NULL DEFAULT 0,
    last_missed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS attempt_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game TEXT NOT NULL,
    puzzle_type TEXT NOT NULL,
    pattern_tag TEXT NOT NULL,
    prompt_key TEXT NOT NULL,
    correct INTEGER NOT NULL,
    hints_used INTEGER NOT NULL DEFAULT 0,
    response_ms INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function getStatsPayload() {
  const patterns = db.prepare('SELECT * FROM pattern_stats').all();

  // 4-day rolling window stats & 2-day vs prior-2-day improvement trend
  const windowStats = db
    .prepare(`
      SELECT
        pattern_tag,
        COUNT(*) AS recent_attempts,
        SUM(correct) AS recent_correct,
        SUM(CASE WHEN created_at >= datetime('now', '-2 days') THEN correct ELSE 0 END) AS last2_correct,
        SUM(CASE WHEN created_at >= datetime('now', '-2 days') THEN 1 ELSE 0 END) AS last2_attempts,
        SUM(CASE WHEN created_at < datetime('now', '-2 days') THEN correct ELSE 0 END) AS prev2_correct,
        SUM(CASE WHEN created_at < datetime('now', '-2 days') THEN 1 ELSE 0 END) AS prev2_attempts
      FROM attempt_history
      WHERE created_at >= datetime('now', '-4 days')
      GROUP BY pattern_tag
    `)
    .all();

  const windowByPattern = {};
  for (const w of windowStats) {
    const recentAccuracy = w.recent_attempts > 0 ? w.recent_correct / w.recent_attempts : null;
    const last2Acc = w.last2_attempts > 0 ? w.last2_correct / w.last2_attempts : null;
    const prev2Acc = w.prev2_attempts > 0 ? w.prev2_correct / w.prev2_attempts : null;
    const improving =
      last2Acc !== null && prev2Acc !== null ? last2Acc >= prev2Acc : null;
    windowByPattern[w.pattern_tag] = {
      recentAttempts: w.recent_attempts,
      recentCorrect: w.recent_correct,
      recentAccuracy,
      improving,
    };
  }

  const enrichedPatterns = patterns.map((p) => ({
    ...p,
    window4d: windowByPattern[p.pattern_tag] || {
      recentAttempts: 0,
      recentCorrect: 0,
      recentAccuracy: null,
      improving: null,
    },
  }));

  // Active unresolved mistakes from the last 4 days (or high miss_count), weighted by miss_count
  const activeMistakes = db
    .prepare(`
      SELECT prompt_key, game, puzzle_type, pattern_tag, question_json, miss_count, resolved, last_missed_at
      FROM mistakes
      WHERE resolved = 0
        AND (last_missed_at >= datetime('now', '-4 days') OR miss_count >= 2)
      ORDER BY miss_count DESC, last_missed_at DESC
      LIMIT 25
    `)
    .all()
    .map((row) => {
      try {
        return {
          ...row,
          weight: Math.min(5, Math.max(1, row.miss_count)),
          question: JSON.parse(row.question_json),
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return { patterns: enrichedPatterns, activeMistakes };
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, { ok: true, dbPath: DB_PATH });
  }

  if (req.method === 'GET' && urlPath === '/api/stats') {
    return sendJson(res, 200, getStatsPayload());
  }

  if (req.method === 'POST' && urlPath === '/api/attempt') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        const {
          game = 'unknown',
          puzzleType = 'math',
          patternTag = 'general',
          promptKey = '',
          question = null,
          correct = false,
          hintsUsed = false,
          responseMs = 0,
        } = JSON.parse(body || '{}');

        const cleanMs = Math.max(0, Math.round(responseMs));

        db.prepare(`
          INSERT INTO attempt_history (game, puzzle_type, pattern_tag, prompt_key, correct, hints_used, response_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          game,
          puzzleType,
          patternTag,
          promptKey || `${puzzleType}:unknown`,
          correct ? 1 : 0,
          hintsUsed ? 1 : 0,
          cleanMs
        );

        db.prepare(`
          INSERT INTO pattern_stats (pattern_tag, attempts, correct, hints_used, total_response_ms, recent_misses, updated_at)
          VALUES (?, 1, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          ON CONFLICT(pattern_tag) DO UPDATE SET
            attempts = attempts + 1,
            correct = correct + excluded.correct,
            hints_used = hints_used + excluded.hints_used,
            total_response_ms = total_response_ms + excluded.total_response_ms,
            recent_misses = CASE WHEN excluded.correct = 1 THEN MAX(0, recent_misses - 1) ELSE recent_misses + 1 END,
            updated_at = CURRENT_TIMESTAMP
        `).run(
          patternTag,
          correct ? 1 : 0,
          hintsUsed ? 1 : 0,
          cleanMs,
          correct ? 0 : 1
        );

        if (promptKey && question) {
          if (!correct) {
            db.prepare(`
              INSERT INTO mistakes (prompt_key, game, puzzle_type, pattern_tag, question_json, miss_count, resolved, last_missed_at)
              VALUES (?, ?, ?, ?, ?, 1, 0, CURRENT_TIMESTAMP)
              ON CONFLICT(prompt_key) DO UPDATE SET
                miss_count = miss_count + 1,
                resolved = 0,
                last_missed_at = CURRENT_TIMESTAMP
            `).run(promptKey, game, puzzleType, patternTag, JSON.stringify(question));
          } else if (!hintsUsed) {
            db.prepare(`
              UPDATE mistakes SET resolved = 1 WHERE prompt_key = ?
            `).run(promptKey);
          }
        }

        return sendJson(res, 200, { ok: true, ...getStatsPayload() });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`games4yo SQLite DB server listening at http://127.0.0.1:${PORT}`);
  console.log(`Database file: ${DB_PATH}`);
});
