#!/usr/bin/env node
/**
 * PostToolUse hook: Run eslint --fix on edited .ts/.tsx files inside src/.
 * Reports unfixable errors to Claude. Never blocks.
 */

import { execSync } from 'child_process';
import path from 'path';

const PROJECT_ROOT  = path.resolve(import.meta.dirname, '../..');
const SRC_DIR       = path.join(PROJECT_ROOT, 'src');
const TS_EXTENSIONS = new Set(['.ts', '.tsx']);

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  let toolCall;
  try { toolCall = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { process.exit(0); }

  const filePath = (toolCall.tool_input ?? {}).file_path ?? '';
  const resolved = path.resolve(filePath);

  if (!filePath || !resolved.startsWith(SRC_DIR) || !TS_EXTENSIONS.has(path.extname(filePath))) {
    process.exit(0);
  }

  try {
    execSync(`npx eslint --fix "${resolved}"`, { cwd: PROJECT_ROOT, encoding: 'utf8', stdio: 'pipe' });
  } catch (error) {
    const output = [error.stdout, error.stderr].filter(Boolean).join('\n').trim();
    if (output) {
      process.stdout.write(
        `⚠️ ESLint errors in ${path.relative(PROJECT_ROOT, resolved)} after auto-fix:\n\n${output}\n`
      );
    }
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
