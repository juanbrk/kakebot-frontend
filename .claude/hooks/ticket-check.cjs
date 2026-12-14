#!/usr/bin/env node
// PostToolUse (Edit|Write|MultiEdit). Two mutually exclusive triggers:
//   1. Edit on TICKET.md        -> warn (advisory) if it passes 150 lines.
//   2. Edit on a source file    -> uncheck `[x] pr-audit` in ## Checkpoints.
// Never creates TICKET.md or sections, never touches technician-check,
// never blocks (exit 0 on every path). Named .cjs because package.json is ESM.
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const LINE_LIMIT = 150;
const SOURCE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.css', '.html', '.json']);
const EXCLUDED_PREFIXES = ['.claude/', 'docs/', 'node_modules/', 'dist/'];
const EXCLUDED_NAMES = new Set(['TICKET.md', 'package-lock.json']);

function git(args, cwd) {
  try {
    return execFileSync('git', ['-C', cwd, ...args], {
      encoding: 'utf8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function isSourceFile(root, absFile) {
  const rel = path.relative(root, absFile).split(path.sep).join('/');
  if (!rel || rel.startsWith('../')) return false;
  if (EXCLUDED_PREFIXES.some((p) => rel.startsWith(p))) return false;
  const base = path.basename(rel);
  if (EXCLUDED_NAMES.has(base) || /^memory-.*\.md$/.test(base)) return false;
  return SOURCE_EXT.has(path.extname(base).toLowerCase());
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function main() {
  let payload = {};
  try {
    payload = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return;
  }

  const base = payload.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const root = git(['rev-parse', '--show-toplevel'], base);
  if (!root) return;

  const ticketPath = path.join(root, 'TICKET.md');
  if (!fs.existsSync(ticketPath)) return;

  const filePath = payload.tool_input && payload.tool_input.file_path;
  if (!filePath) return;
  const absFile = path.resolve(base, filePath);

  let content;
  try {
    content = fs.readFileSync(ticketPath, 'utf8');
  } catch {
    return;
  }

  // Trigger 2: the ticket itself was edited -> size check only, never uncheck.
  if (path.resolve(ticketPath) === absFile) {
    const lines = content.replace(/\n$/, '').split('\n').length;
    if (lines > LINE_LIMIT) {
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext: `TICKET.md has ${lines} lines (limit ${LINE_LIMIT}). Consider running /ticket-consolidate when convenient.`,
          },
        })
      );
    }
    return;
  }

  // Trigger 1: a source file was edited -> uncheck pr-audit.
  if (!isSourceFile(root, absFile)) return;

  const heading = /^##[ \t]+Checkpoints\b.*$/im.exec(content);
  if (!heading) return;
  const start = heading.index + heading[0].length;
  const rest = content.slice(start);
  const next = /^##[ \t]/m.exec(rest);
  const end = next ? start + next.index : content.length;

  const section = content.slice(start, end);
  const updated = section.replace(
    /^([ \t]*-[ \t]+)\[x\]([ \t]+pr-audit\b).*$/im,
    (_m, bullet, name) => `${bullet}[ ]${name} — ${today()}`
  );
  if (updated === section) return;

  fs.writeFileSync(ticketPath, content.slice(0, start) + updated + content.slice(end));
}

try {
  main();
} catch {
  // never block
}
process.exit(0);
