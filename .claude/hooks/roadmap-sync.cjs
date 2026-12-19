#!/usr/bin/env node
// SessionStart (startup). Reads the table of docs/roadmap.md in the main checkout,
// asks Trello which list each "Pendiente" card is in, and flips the row to "Hecho"
// when the card is in HECHO. Rows without a Trello link, or whose Trello cell says
// [Familia] or "checklist", are skipped. Never blocks (exit 0 on every path).
// TRELLO_KEY/TRELLO_TOKEN come from the environment; the command in settings
// fills them from the macOS Keychain for this process only.
// Named .cjs because package.json is ESM. Pure logic is exported for the tests in
// roadmap-sync.test.js.
'use strict';

const DONE_LIST = 'HECHO';
const PENDING = 'Pendiente';
const DONE = 'Hecho';
const SHORTLINK_RE = /trello\.com\/c\/([A-Za-z0-9]+)/;

// Cells of a markdown table row, trimmed, or null when the line is not a row.
function cellsOf(line) {
  const t = line.trim();
  if (t.length < 2 || !t.startsWith('|') || !t.endsWith('|')) return null;
  return t.slice(1, -1).split('|').map((c) => c.trim());
}

// Column positions when `cells` is the roadmap's header (ID, Trello and Estado,
// found by name, not by position), or null.
function headerCols(cells) {
  const id = cells.indexOf('ID');
  const trello = cells.indexOf('Trello');
  const estado = cells.indexOf('Estado');
  return id >= 0 && trello >= 0 && estado >= 0 ? { id, trello, estado } : null;
}

// True when `md` has a table the hook can read. Lets `run` tell "nothing to do"
// apart from "a renamed column hid the table".
function hasRoadmapTable(md) {
  return md.split('\n').some((line) => {
    const cells = cellsOf(line);
    return cells !== null && headerCols(cells) !== null;
  });
}

// Rows of every table whose header has ID, Trello and Estado, minus the rows the
// hook must skip. `estadoCol` is internal.
function scanTable(md) {
  const rows = [];
  let cols = null;

  md.split('\n').forEach((line, lineIndex) => {
    const cells = cellsOf(line);
    if (!cells) {
      cols = null; // a non-table line ends the current table
      return;
    }
    if (!cols) {
      cols = headerCols(cells);
      return;
    }
    if (cells.every((c) => /^:?-+:?$/.test(c))) return; // separator row

    const trelloCell = cells[cols.trello] || '';
    const lower = trelloCell.toLowerCase();
    if (lower.includes('[familia]') || lower.includes('checklist')) return;
    const link = SHORTLINK_RE.exec(trelloCell);
    if (!link) return;

    rows.push({
      lineIndex,
      id: cells[cols.id],
      shortLink: link[1],
      estado: cells[cols.estado],
      estadoCol: cols.estado,
    });
  });

  return rows;
}

function parseRoadmapRows(md) {
  return scanTable(md).map(({ lineIndex, id, shortLink, estado }) => ({ lineIndex, id, shortLink, estado }));
}

function rowsToCheck(rows) {
  return rows.filter((r) => r.estado === PENDING);
}

function isDoneList(name) {
  return typeof name === 'string' && name.trim().toUpperCase() === DONE_LIST;
}

// Flips "Pendiente" → "Hecho" in the Estado cell of the rows whose ID is in `ids`.
// Re-parses `md` itself, so it is safe on a freshly re-read file and idempotent.
// Every other byte (spacing, other cells, CRLF) stays as it was.
function applyDone(md, ids) {
  const lines = md.split('\n');
  const changed = [];

  for (const row of scanTable(md)) {
    if (!ids.has(row.id) || row.estado !== PENDING) continue;
    // `split('|')` on "| a | b |" gives ['', ' a ', ' b ', ''] (plus any indent
    // in the first part), so cell N is part N + 1.
    const parts = lines[row.lineIndex].split('|');
    const k = row.estadoCol + 1;
    parts[k] = parts[k].replace(PENDING, DONE);
    lines[row.lineIndex] = parts.join('|');
    changed.push(row.id);
  }

  return { content: lines.join('\n'), changed };
}

function formatReport(ids) {
  return ids.map((id) => `${id} pasó a ${DONE}: pedí revisión de impacto`).join('\n');
}

// ---------------------------------------------------------------------------
// I/O. `fetchImpl` is injected so the tests never touch the network.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const API = 'https://api.trello.com/1';
const REQUEST_TIMEOUT_MS = 5000;

// Asks Trello for the list of each row's card, all in parallel. Credentials go in
// the Authorization header, never in the URL, and an error is reduced to
// "<ID>: HTTP <status>" / "<ID>: sin red", so nothing secret reaches the output.
async function checkCards(rows, { key, token, fetchImpl, timeoutMs = REQUEST_TIMEOUT_MS }) {
  const headers = {
    Accept: 'application/json',
    Authorization: `OAuth oauth_consumer_key="${key}", oauth_token="${token}"`,
  };
  const results = await Promise.all(
    rows.map(async (row) => {
      const url = `${API}/cards/${encodeURIComponent(row.shortLink)}?fields=closed&list=true&list_fields=name`;
      try {
        const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
        if (!res.ok) return { row, error: `HTTP ${res.status}` };
        const card = await res.json();
        return { row, done: isDoneList(card && card.list && card.list.name) };
      } catch (err) {
        return { row, error: err && err.name === 'TimeoutError' ? 'sin respuesta' : 'sin red' };
      }
    })
  );
  return {
    doneIds: results.filter((r) => r.done).map((r) => r.row.id),
    errors: results.filter((r) => r.error).map((r) => `${r.row.id}: ${r.error}`),
  };
}

// Write to a temp file in the same folder, then rename: the roadmap is never
// left half-written.
function writeAtomic(file, content) {
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.roadmap-sync-${process.pid}.tmp`);
  fs.writeFileSync(tmp, content);
  try {
    fs.renameSync(tmp, file);
  } catch (err) {
    fs.rmSync(tmp, { force: true });
    throw err;
  }
}

// One sync pass. Returns the line(s) to show, or null when there is nothing to say.
async function run({ roadmapPath, key, token, fetchImpl }) {
  if (!roadmapPath || !fs.existsSync(roadmapPath)) return null; // fresh clone: no roadmap
  if (!key || !token) {
    return 'roadmap-sync: faltan TRELLO_KEY/TRELLO_TOKEN (Llavero: kakebot-trello-key, kakebot-trello-token); no se revisó el roadmap';
  }

  const md = fs.readFileSync(roadmapPath, 'utf8');
  if (!hasRoadmapTable(md)) {
    return 'roadmap-sync: el roadmap no tiene una tabla con columnas ID, Trello y Estado; no se revisó nada';
  }
  const pending = rowsToCheck(parseRoadmapRows(md));
  if (pending.length === 0) return null;

  const { doneIds, errors } = await checkCards(pending, { key, token, fetchImpl });
  if (errors.length > 0) {
    const shown = errors.slice(0, 3).join(', ');
    const more = errors.length > 3 ? ` y ${errors.length - 3} más` : '';
    return `roadmap-sync: Trello falló (${shown}${more}); no se tocó el roadmap`;
  }
  if (doneIds.length === 0) return null;

  // Re-read right before writing, in case the roadmap was edited meanwhile.
  const { content, changed } = applyDone(fs.readFileSync(roadmapPath, 'utf8'), new Set(doneIds));
  if (changed.length === 0) return null;
  writeAtomic(roadmapPath, content);
  return formatReport(changed);
}

// ROADMAP_PATH overrides the roadmap for manual tests on a copy. Set but empty
// (a test whose variable did not expand) it stops with a warning instead of
// falling back to the real roadmap. `locate` runs only when it is unset.
function resolveRoadmapPath(env, locate) {
  const override = env.ROADMAP_PATH;
  if (override === undefined) return { roadmapPath: locate() };
  if (override.trim() === '') return { error: 'roadmap-sync: ROADMAP_PATH está vacío; no se tocó ningún roadmap' };
  return { roadmapPath: override };
}

// docs/roadmap.md of the main checkout, also from a worktree: the common git dir
// is the main checkout's .git.
function locateRoadmap(cwd) {
  try {
    const commonDir = execFileSync('git', ['-C', cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir'], {
      encoding: 'utf8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return path.join(path.dirname(commonDir), 'docs', 'roadmap.md');
  } catch {
    return null;
  }
}

async function main() {
  let payload = {};
  if (!process.stdin.isTTY) {
    try {
      payload = JSON.parse(fs.readFileSync(0, 'utf8'));
    } catch {
      // manual run without a payload: fall back to the env / cwd
    }
  }
  const base = payload.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const { roadmapPath, error } = resolveRoadmapPath(process.env, () => locateRoadmap(base));
  if (error) return error;

  let message;
  try {
    message = await run({
      roadmapPath,
      key: process.env.TRELLO_KEY,
      token: process.env.TRELLO_TOKEN,
      fetchImpl: fetch,
    });
  } catch {
    message = 'roadmap-sync: error inesperado; no se tocó el roadmap';
  }
  return message;
}

if (require.main === module) {
  main()
    .catch(() => null)
    .then((message) => {
      if (!message) return process.exit(0);
      const out = JSON.stringify({
        systemMessage: message,
        hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: message },
      });
      // Exit only once stdout is flushed: on macOS a pipe write can be async.
      process.stdout.write(out, () => process.exit(0));
    });
}

module.exports = {
  parseRoadmapRows,
  rowsToCheck,
  isDoneList,
  applyDone,
  formatReport,
  checkCards,
  run,
  resolveRoadmapPath,
};
