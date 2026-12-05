// ECC-inspired PreToolUse safety shield for it-vocab (cross-platform Node.js).
// Blocks accidental git staging of ignored source materials (/formde/),
// destructive git resets, and client-side secret leaks.

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { raw += chunk; });
process.stdin.on('end', () => {
  try {
    const payload = raw.trim() ? JSON.parse(raw) : {};
    const toolName = payload?.toolCall?.name || '';
    const args = payload?.toolCall?.args || {};

    if (toolName === 'run_command') {
      const cmd = String(args.CommandLine || '');

      // Block staging protected raw exam/workbook source directory
      if (/\bgit\s+add\b/i.test(cmd) && /(^|[\s"'\\/])formde([\\/'"\s]|$)/i.test(cmd)) {
        return respond('deny', 'Blocked by ECC shield: Do not stage raw source files from /formde/ into Git.');
      }

      // Prompt before destructive git operations
      if (/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|push\s+--force)\b/i.test(cmd)) {
        return respond('ask', 'Destructive Git command detected by ECC shield. Confirm before proceeding.');
      }
    }

    if (toolName === 'write_file' || toolName === 'edit_file') {
      const targetPath = String(args.Path || '').replaceAll('\\', '/');
      const isClientBundled = /\/(src|public)\//.test(targetPath) || targetPath.endsWith('/index.html');

      if (isClientBundled) {
        const textChunks = [
          args.Content || '',
          args.Replacement || '',
          ...(Array.isArray(args.Edits) ? args.Edits.map(e => e?.Replacement || '') : []),
        ].join('\n');

        // Detect real API key patterns (OpenAI sk-..., Google AIza..., GitHub ghp_...)
        if (/\b(sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,})\b/.test(textChunks)) {
          return respond('deny', 'Blocked by ECC shield: Potential API secret detected in client-bundled file.');
        }
      }
    }

    return respond('allow');
  } catch {
    // Fail open with allow on malformed hook input so normal workflow isn't bricked
    return respond('allow');
  }
});

function respond(decision, reason) {
  const out = reason ? { decision, reason } : { decision };
  process.stdout.write(JSON.stringify(out));
}
