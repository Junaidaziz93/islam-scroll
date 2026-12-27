/* Makes the web version: node web/build.mjs OUT_FOLDER
   It is the interface of the Android app (src/assets) with the files of this folder around it. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const out = process.argv[2] || 'site', here = import.meta.dirname, assets = path.join(here, '../src/assets');
fs.cpSync(assets, out, { recursive: true });
for (const f of ['web.js', 'after.js', 'web.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-mask.png']) fs.copyFileSync(path.join(here, f), path.join(out, f));

const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('not in index.html: ' + a); return s.replace(a, b); };
let html = fs.readFileSync(path.join(assets, 'index.html'), 'utf8');
html = swap(html, 'user-scalable=no">', 'user-scalable=no,viewport-fit=cover">');
html = swap(html, '<link rel="stylesheet" href="app.css">', `<meta name="description" content="Quran with Urdu translation, hadith and duas in one feed. Free, no account.">
<meta name="theme-color" content="#ffffff">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-512.png">
<link rel="stylesheet" href="app.css">
<link rel="stylesheet" href="web.css">`);
html = swap(html, '<script src="surahs.js">', '<script src="web.js"></script>\n<script src="surahs.js">');
html = swap(html, '<script src="reels.js"></script>', '<script src="reels.js"></script>\n<script src="after.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), html);

/* The files that the first screen needs are kept in the browser; the large ones only once they are used. */
const LATER = /^(ocr\/|words\.txt|cities\.txt|videos\/|sw\.js|\.nojekyll)/, files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.relative(out, path.join(f.parentPath, f.name)).split(path.sep).join('/')).sort();
const hash = createHash('sha256'); for (const f of files) if (!/^(videos\/|sw\.js)/.test(f)) hash.update(f).update(fs.readFileSync(path.join(out, f)));
const worker = fs.readFileSync(path.join(here, 'sw.js'), 'utf8');
const version = hash.update(worker).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(out, 'sw.js'), worker.replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(files.filter(f => !LATER.test(f)))));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('web version', version, 'in', out);
