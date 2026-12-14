#!/usr/bin/env node
/**
 * PreToolUse hook: Block access to sensitive files.
 * Exit 2 blocks the tool call; stderr is sent to Claude.
 * `.env.example` is the committed template and is allowed.
 */

const SENSITIVE_PATTERNS = ['.env', '.pem', '.key', 'secrets/', 'credentials/'];
const ALLOWED = ['.env.example'];

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  let toolCall;
  try { toolCall = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { process.exit(0); }

  const input = toolCall.tool_input ?? {};
  const candidates = [
    input.file_path ?? '',
    input.path ?? '',
    input.command ?? '',
    ...(Array.isArray(input.paths) ? input.paths : []),
  ].map(c => ALLOWED.reduce((acc, a) => acc.split(a).join(''), c));

  const matched = candidates.find(c =>
    SENSITIVE_PATTERNS.some(p => c.includes(p))
  );

  if (matched) {
    process.stderr.write(
      `🚫 Hook blocked: access to sensitive path not allowed.\n` +
      `  Matched: "${matched}"\n` +
      `  Patterns: ${SENSITIVE_PATTERNS.join(', ')}\n` +
      `  Ask the user to share specific values instead.\n`
    );
    process.exit(2);
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
