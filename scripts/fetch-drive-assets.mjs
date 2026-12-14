import { mkdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';

const FOLDER_ID = '1liQ-arPGe2gfhZHhDl37khDesf9si8bv';
const RAW_DIR = new URL('../raw-assets/', import.meta.url);

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  await mkdir(RAW_DIR, { recursive: true });
  const listUrl = `https://drive.google.com/embeddedfolderview?id=${FOLDER_ID}#list`;
  console.log(`Fetching folder index: ${listUrl}`);
  const res = await fetch(listUrl);
  if (!res.ok) throw new Error(`Failed to fetch folder list: ${res.status}`);
  const html = await res.text();

  const regex = /entry-([A-Za-z0-9_-]{20,}).*?flip-entry-title">([^<]+)</gs;
  const entries = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    entries.push({ id: match[1], name: match[2].trim() });
  }

  console.log(`Found ${entries.length} files in Google Drive folder.`);
  for (const [idx, item] of entries.entries()) {
    const outPath = new URL(item.name, RAW_DIR);
    if (await exists(outPath)) {
      console.log(`[${idx + 1}/${entries.length}] Skip (exists): ${item.name}`);
      continue;
    }
    const dlUrl = `https://drive.google.com/uc?export=download&id=${item.id}`;
    const dlRes = await fetch(dlUrl, { redirect: 'follow' });
    if (!dlRes.ok) {
      throw new Error(`Failed to download ${item.name} (${item.id}): ${dlRes.status}`);
    }
    const buf = Buffer.from(await dlRes.arrayBuffer());
    await writeFile(outPath, buf);
    console.log(`[${idx + 1}/${entries.length}] Downloaded: ${item.name} (${(buf.length / 1024).toFixed(1)} KB)`);
  }
  console.log('Done fetching all Drive assets.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
