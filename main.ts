// Entry program for the boost-x-daily-20261201-0600 bounty.
// Node 22, standard library only.
//
// What this entry really is: up to four of my own quote posts on X, all
// from @cancan2799, each quoting a different recent post from @makefunai
// and carrying @makefunai plus my play code in its own words. The addresses
// of those posts live in POSTS.json at the repository root. The grader
// reads POSTS.json from the repository itself, and the posts from X —
// nothing this program writes is scored. So this program has one small
// job: check that POSTS.json is shaped the way the bounty expects, then
// hand its exact bytes over to /output/POSTS.json and exit 0.
//
// Run it outside the grader container like this:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repoDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const inPath = join(repoDir, 'POSTS.json');
const outPath = join(outDir, 'POSTS.json');

function reject(reason: string): never {
  console.error(`main.ts: refusing POSTS.json — ${reason}`);
  process.exit(1);
}

// A post address is https://x.com/<handle>/status/<digits> and nothing else.
const addressPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;

const bytes = readFileSync(inPath, 'utf8');

let document: unknown;
try {
  document = JSON.parse(bytes);
} catch (error) {
  reject(`could not be parsed as JSON: ${(error as Error).message}`);
}

if (typeof document !== 'object' || document === null || Array.isArray(document)) {
  reject('must be a JSON object with a "posts" list');
}

const list = (document as { posts?: unknown }).posts;
if (!Array.isArray(list)) {
  reject('"posts" must be a list of post addresses');
}
if (list.length < 1 || list.length > 4) {
  reject(`must name 1 to 4 posts, but names ${list.length}`);
}

const alreadySeen = new Set<string>();
let owner: string | undefined;
for (const entry of list) {
  if (typeof entry !== 'string') {
    reject(`every post address must be text, found ${JSON.stringify(entry)}`);
  }
  const match = addressPattern.exec(entry);
  if (match === null) {
    reject(`"${entry}" is not an https://x.com/<handle>/status/<digits> address`);
  }
  if (alreadySeen.has(entry)) {
    reject(`post listed twice: ${entry}`);
  }
  alreadySeen.add(entry);
  const account = match[1];
  if (account.toLowerCase() === 'makefunai') {
    reject(`a post by @makefunai itself is not one of my posts: ${entry}`);
  }
  if (owner === undefined) {
    owner = account;
  } else if (account !== owner) {
    reject(`all posts must come from one account, but found @${owner} and @${account}`);
  }
}

// Write the bytes through unchanged: re-encoding the parsed JSON could
// shuffle whitespace or key order, and the grader should see exactly
// what the repository holds.
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, bytes, 'utf8');
console.log(`main.ts: copied ${list.length} post address(es) from @${owner} to ${outPath}`);
