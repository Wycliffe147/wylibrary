#!/usr/bin/env node
/**
 * Wylibrary — R2 PDF Integrity Scanner
 * Verifies every PDF in public/files-index.json has a valid %PDF- header
 * and %%EOF tail marker using HTTP Range requests (rate-limit-safe for r2.dev).
 *
 * Usage:
 *   npm run check-pdfs
 *   node scripts/check-pdfs.mjs --bucket=1
 *   node scripts/check-pdfs.mjs --bucket=2
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_PATH = path.resolve(__dirname, '../public/files-index.json');

const args = process.argv.slice(2);
const bucketArg = args.find(a => a.startsWith('--bucket='));
const filterBucket = bucketArg ? Number(bucketArg.split('=')[1]) : null;

const index = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
const pdfs = index.filter(f =>
  f.path &&
  f.path.toLowerCase().endsWith('.pdf') &&
  (filterBucket === null || f.bucket === filterBucket)
);

const b1 = pdfs.filter(f => f.path.startsWith('Books/'));
const b2 = pdfs.filter(f => !f.path.startsWith('Books/'));

console.log(`🔍 Checking ${pdfs.length} PDFs (Bucket 1: ${b1.length}, Bucket 2: ${b2.length})...`);

const fatal = [];
const warnings = [];
let checked = 0;

function getUrl(f) {
  const base = f.path.startsWith('Books/')
    ? 'https://media1.wylibrary.org'
    : 'https://pub-de3a22d4e4324e8ba9a0690313176f71.r2.dev';
  return `${base}/${f.path.split('/').map(encodeURIComponent).join('/')}`;
}

async function fetchRange(url, start, end, retries = 4) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Range: `bytes=${start}-${end}` },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429 && attempt < retries) {
        await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

async function checkFile(f) {
  const url = getUrl(f);
  try {
    const headRes = await fetchRange(url, 0, 1023);
    if (headRes.status !== 200 && headRes.status !== 206) {
      fatal.push({ path: f.path, bucket: f.bucket, reason: `HTTP ${headRes.status}` });
      return;
    }
    const headBuf = Buffer.from(await headRes.arrayBuffer());
    if (headBuf.length > 0 && headBuf.every(b => b === 0)) {
      fatal.push({ path: f.path, bucket: f.bucket, reason: 'ALL_ZEROS' });
      return;
    }
    if (!headBuf.toString('latin1').includes('%PDF-')) {
      fatal.push({ path: f.path, bucket: f.bucket, reason: 'NO_PDF_HEADER' });
      return;
    }

    const tailStart = Math.max(0, (f.size || 1024) - 1024);
    const tailEnd = Math.max(0, (f.size || 1024) - 1);
    const tailRes = await fetchRange(url, tailStart, tailEnd);
    if (tailRes.status !== 200 && tailRes.status !== 206) {
      fatal.push({ path: f.path, bucket: f.bucket, reason: `TAIL HTTP ${tailRes.status}` });
      return;
    }
    const tailBuf = Buffer.from(await tailRes.arrayBuffer());
    if (!tailBuf.toString('latin1').includes('%%EOF')) {
      warnings.push({ path: f.path, bucket: f.bucket, reason: 'NO_EOF_MARKER (truncated)' });
    }
  } catch (err) {
    fatal.push({ path: f.path, bucket: f.bucket, reason: `ERR: ${err.message}` });
  }
}

async function runPool(items, concurrency, delayMs) {
  let i = 0;
  async function worker() {
    while (true) {
      const idx = i++;
      if (idx >= items.length) break;
      await checkFile(items[idx]);
      checked++;
      if (checked % 250 === 0) {
        console.log(`   Progress: ${checked}/${pdfs.length} (fatal=${fatal.length}, warnings=${warnings.length})`);
      }
      if (delayMs > 0) await new Promise(r => setTimeout(r, delayMs));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length || 1) }, () => worker()));
}

if (b1.length) await runPool(b1, 15, 0);
if (b2.length) await runPool(b2, 4, 120);

console.log(`\n✅ Scan complete: ${checked} PDFs checked.`);
console.log(`   Fatal (unreadable): ${fatal.length}`);
console.log(`   Warnings (truncated/no %%EOF): ${warnings.length}`);

if (fatal.length) {
  console.log('\n❌ Fatal PDFs:');
  for (const x of fatal) console.log(`   [${x.reason}] (bucket=${x.bucket}) ${x.path}`);
}
if (warnings.length) {
  console.log('\n⚠️  Truncated PDFs:');
  for (const x of warnings) console.log(`   [${x.reason}] (bucket=${x.bucket}) ${x.path}`);
}

process.exit(fatal.length > 0 ? 1 : 0);
