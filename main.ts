// The Funniest Sick-Day Excuse
//
// Writes one line: the sick-day excuse the entry submits. The round's gate
// accepts UTF-8 text of 1 to 200 characters that is not only white space, so
// this program writes the line, reads the bytes back, and re-checks them
// against the gate before it reports success.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LINE =
  "Can't come in - gout. Doctor asked what I'd been eating, I said 'a whole baked camembert', and he put his pen down.";

const MIN_CHARS = 1;
const MAX_CHARS = 200;

function outDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (typeof fromEnv === 'string' && fromEnv.length > 0) return fromEnv;
  return '/output';
}

// The gate as the sealed scorer words it: UTF-8 text, 1 to 200 characters,
// not only white space. A trailing line terminator is not part of the line and
// would only cost bytes on the tie-break, so it is refused here too.
function gateProblem(text: string): string | null {
  const chars = [...text].length;
  if (chars < MIN_CHARS) return `too short: ${chars} characters`;
  if (chars > MAX_CHARS) return `too long: ${chars} characters`;
  if (text.trim().length === 0) return 'only white space';
  if (/[\r\n]/.test(text)) return 'carries a line terminator';
  if (text.charCodeAt(0) === 0xfeff) return 'starts with a byte-order mark';
  return null;
}

function main(): void {
  const problem = gateProblem(LINE);
  if (problem !== null) {
    process.stderr.write(`refusing to write: ${problem}\n`);
    process.exitCode = 1;
    return;
  }

  const dir = outDir();
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'entry.txt');
  writeFileSync(path, LINE, 'utf8');

  // Read the bytes back and hold them to the same gate, so a write that did
  // not land (or landed mangled) fails loudly instead of passing silently.
  const written = readFileSync(path);
  const reread = written.toString('utf8');
  if (!Buffer.from(LINE, 'utf8').equals(written) || reread !== LINE) {
    process.stderr.write('refusing to pass: entry.txt on disk is not the line\n');
    process.exitCode = 1;
    return;
  }
  const rereadProblem = gateProblem(reread);
  if (rereadProblem !== null) {
    process.stderr.write(`refusing to pass: ${rereadProblem}\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `wrote ${path}: ${[...reread].length} characters, ${written.byteLength} bytes\n`,
  );
}

main();
