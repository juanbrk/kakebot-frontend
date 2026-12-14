#!/usr/bin/env node
/**
 * PostToolUse hook: Run tsc --noEmit after editing files inside src/.
 * Reports type errors to Claude for self-correction. Never blocks.
 */

import { execSync } from 'child_process';
import path from 'path';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../..');
const SRC_DIR      = path.join(PROJECT_ROOT, 'src');

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  let toolCall;
  try { toolCall = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { process.exit(0); }

  const filePath = (toolCall.tool_input ?? {}).file_path ?? '';
  if (!filePath || !path.resolve(filePath).startsWith(SRC_DIR)) process.exit(0);

  try {
    execSync('npx tsc --noEmit', { cwd: PROJECT_ROOT, encoding: 'utf8', stdio: 'pipe' });
  } catch (error) {
    const output = [error.stdout, error.stderr].filter(Boolean).join('\n').trim();
    if (output) {
      process.stdout.write(
        `❌ TypeScript errors after editing ${path.relative(PROJECT_ROOT, filePath)}:\n\n${output}\n`
      );
    }
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
