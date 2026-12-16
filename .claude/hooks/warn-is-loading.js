#!/usr/bin/env node
/**
 * PostToolUse advisory: warn when `isLoading` is used instead of `isFetching`
 * in component/page files that also render a skeleton or spinner. Never blocks.
 */

import { readFileSync } from 'fs';
import path from 'path';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../..');
const WATCHED_DIRS = ['components', 'pages'].map(d => path.join(PROJECT_ROOT, 'src', d));

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  let toolCall;
  try { toolCall = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { process.exit(0); }

  const filePath = (toolCall.tool_input ?? {}).file_path ?? '';
  const resolved = path.resolve(filePath);
  if (!filePath || !filePath.endsWith('.tsx') || !WATCHED_DIRS.some(d => resolved.startsWith(d))) {
    process.exit(0);
  }

  let content;
  try { content = readFileSync(filePath, 'utf8'); }
  catch { process.exit(0); }

  if (/\bisFetching\b/.test(content)) process.exit(0);

  const matches = [];
  content.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (/^(interface|type)\s/.test(t) || t.startsWith('//') || t.startsWith('*')) return;
    if (/\bisLoading\b/.test(line) && /=\s*use[A-Za-z]+\s*\(/.test(line)) {
      matches.push(`  Line ${i + 1}: ${t}`);
    }
  });

  const hasLoadingIndicator =
    /\bSkeleton\b/.test(content) ||
    /isLoading\s*&&/.test(content) ||
    /\bspinner\b/i.test(content);

  if (matches.length && hasLoadingIndicator) {
    process.stderr.write(
      `\n⚠️  [warn-is-loading] ${path.relative(process.cwd(), filePath)} uses \`isLoading\` from a hook:\n` +
      matches.join('\n') +
      '\n  On queries whose argument can change (month, currency, filters) use `isFetching` (or `currentData`) instead.\n' +
      '  → See .claude/rules/conventions/async-patterns.md\n\n'
    );
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
