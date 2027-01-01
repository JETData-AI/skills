// JET Starter: copies the build kit from this skill into ./jet-kit of the folder you run it in.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dest = path.resolve(process.cwd(), 'jet-kit');
if (path.resolve(here) === dest) throw new Error('Run this from your working folder, not from inside the skill.');
fs.mkdirSync(dest, { recursive: true });
for (const f of ["jet.mjs","kit.mjs","page.html","spec-example.mjs"]) {
  fs.copyFileSync(path.join(here, f), path.join(dest, f));
  console.log('copied jet-kit/' + f);
}
console.log('Kit ready (JET Starter 1.0.2).');
