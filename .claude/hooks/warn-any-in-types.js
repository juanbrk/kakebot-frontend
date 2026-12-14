#!/usr/bin/env node
/**
 * PostToolUse advisory: warn when bare `: any` appears in a *.types.ts file.
 * Never blocks — stderr advisory only.
 */

import { readFileSync } from 'fs';
import path from 'path';

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  let toolCall;
  try { toolCall = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { process.exit(0); }

  const filePath = (toolCall.tool_input ?? {}).file_path ?? '';
  if (!filePath.endsWith('.types.ts')) process.exit(0);

  let content;
  try { content = readFileSync(filePath, 'utf8'); }
  catch { process.exit(0); }

  const matches = [];
  content.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || /\bas\s+any\b/.test(line)) return;
    if (/:\s*any\b/.test(line)) matches.push(`  Line ${i + 1}: ${t}`);
  });

  if (matches.length) {
    process.stderr.write(
      `\n⚠️  [warn-any-in-types] ${path.relative(process.cwd(), filePath)} contains bare \`any\`:\n` +
      matches.join('\n') +
      '\n  → Replace with a typed interface, discriminated union, or recursive alias.\n\n'
    );
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
