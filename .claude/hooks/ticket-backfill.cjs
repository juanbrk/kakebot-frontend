#!/usr/bin/env node
// UserPromptSubmit (fires on every message). Resolves `PENDING-SHA` entries in
// ## Hecho|Done once a real commit has landed: if the `pending-since` marker
// differs from the current HEAD, replace every `PENDING-SHA` with HEAD and drop
// the marker. Never adds a marker, never creates TICKET.md, never blocks.
// Named .cjs because package.json is ESM.
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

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
  let content;
  try {
    content = fs.readFileSync(ticketPath, 'utf8');
  } catch {
    return;
  }
  if (!content.includes('`PENDING-SHA`')) return;

  const heading = /^##[ \t]+(Hecho|Done)\b.*$/im.exec(content);
  if (!heading) return;
  const start = heading.index + heading[0].length;
  const rest = content.slice(start);
  const next = /^##[ \t]/m.exec(rest);
  const end = next ? start + next.index : content.length;
  const section = content.slice(start, end);

  const markerRe = /^[ \t]*<!--\s*pending-since:\s*([0-9a-f]{7,40})\s*-->[ \t]*\r?\n?/im;
  const marker = markerRe.exec(section);
  if (!marker) return;
  if (!section.includes('`PENDING-SHA`')) return;

  const head = git(['rev-parse', '--short', 'HEAD'], root);
  if (!head) return;
  const since = marker[1].toLowerCase();
  if (head.startsWith(since) || since.startsWith(head)) return; // nothing committed yet

  const count = section.split('`PENDING-SHA`').length - 1;
  const updated = section.replace(markerRe, '').replace(/`PENDING-SHA`/g, `\`${head}\``);
  fs.writeFileSync(ticketPath, content.slice(0, start) + updated + content.slice(end));

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'UserPromptSubmit',
        additionalContext: `TICKET.md: backfilled ${count} PENDING-SHA entr${count === 1 ? 'y' : 'ies'} with ${head}.`,
      },
    })
  );
}

try {
  main();
} catch {
  // never block
}
process.exit(0);
