/* Makes the lists of Shorts for the web version: node web/videos.mjs OUT_FOLDER [address of the live site]
   YouTube does not answer other websites, so this runs on GitHub (.github/workflows/web.yml) a few times a day.
   Channels come from src/assets/topics.js and search words from src/assets/reels.js: there is nothing to change here.
   When YouTube does not answer for a channel, its list on the live site is kept. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const [out, live] = process.argv.slice(2), assets = path.join(import.meta.dirname, '../src/assets');
const constant = (file, name) => { const m = new RegExp(`^const ${name} = (\\[[\\s\\S]*?^\\]);`, 'm').exec(fs.readFileSync(path.join(assets, file), 'utf8')); if (!m) throw new Error(`${name} not found in ${file}`); return vm.runInNewContext(m[1]); };
const channels = constant('topics.js', 'CHANNELS'), topics = constant('reels.js', 'REEL_TOPICS');
const wait = ms => new Promise(r => setTimeout(r, ms));

async function page(address) {
  for (let i = 0; ; i++) try {
    const r = await fetch('https://www.youtube.com/' + address, { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en', Cookie: 'SOCS=CAI' }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const m = /ytInitialData = (\{.*?\});<\/script>/s.exec(await r.text()); if (!m) throw new Error('no list in the page');
    return JSON.parse(m[1]);
  } catch (e) { if (i > 1) throw e; await wait(2000 * (i + 1)); }
}
function collect(data, take) {
  const l = new Map(), walk = o => { if (!o || typeof o !== 'object') return; const x = take(o); if (x) { if (/^[\w-]{11}$/.test(x[0]) && x[1]) l.set(x[0], x[1]); return; } for (const k in o) walk(o[k]); };
  walk(data); return [...l];
}
const shortsOf = async id => collect(await page(`channel/${id}/shorts`), o => { const s = o.shortsLockupViewModel; return s && [(/shorts-shelf-item-([\w-]{11})$/.exec(s.entityId || '') || [])[1] || '', s.overlayMetadata?.primaryText?.content]; });
const searchOf = async (id, words) => collect(await page(`channel/${id}/search?query=${encodeURIComponent(words)}`), o => { const v = o.videoRenderer; return v && [/"url":"\/shorts\//.test(JSON.stringify(v.navigationEndpoint || '')) ? v.videoId : '', v.title?.runs?.map(r => r.text).join('')]; });

fs.mkdirSync(out, { recursive: true });
let failed = 0, missing = 0;
for (const c of channels) {
  const now = { shorts: [], search: {} }, errors = []; let old = null;
  const before = async () => old || (old = live ? await fetch(`${live}videos/${c.id}.json`, { signal: AbortSignal.timeout(15000) }).then(r => r.ok ? r.json() : {}).catch(() => ({})) : {});
  try { now.shorts = await shortsOf(c.id); } catch (e) { errors.push(e.message); }
  if (!now.shorts.length) now.shorts = (await before()).shorts || [];
  for (const [, words] of topics) {
    const q = words + ' shorts';
    try { now.search[q] = await searchOf(c.id, q); } catch (e) { errors.push(e.message); now.search[q] = (await before()).search?.[q] || []; }
    await wait(250);
  }
  if (errors.length) failed++; if (!now.shorts.length) missing++;
  fs.writeFileSync(path.join(out, c.id + '.json'), JSON.stringify(now));
  console.log(`${c.n}: ${now.shorts.length} Shorts, ${Object.values(now.search).flat().length} found by topic${errors.length ? `, ${errors.length} errors (${errors[0]})` : ''}`);
}
console.log(`${channels.length} channels, ${failed} with errors, ${missing} without a list`);
if (missing === channels.length) { console.error('No list at all: YouTube did not answer.'); process.exit(1); }
