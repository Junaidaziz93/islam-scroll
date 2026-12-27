/* Makes the web version: node web/build.mjs OUT_FOLDER
   It is the interface of the Android app (src/assets) with the files of this folder around it. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const out = process.argv[2] || 'site', here = import.meta.dirname, assets = path.join(here, '../src/assets');
fs.cpSync(assets, out, { recursive: true });
fs.cpSync(path.join(here, 'fonts'), path.join(out, 'fonts'), { recursive: true });
for (const f of ['web.js', 'after.js', 'web.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-mask.png']) fs.copyFileSync(path.join(here, f), path.join(out, f));

/* The page is our own; the list of scripts is the one of the app. */
const scripts = fs.readFileSync(path.join(assets, 'index.html'), 'utf8').match(/<script src="[^"]+"><\/script>/g);
const mark = '<!-- the scripts of src/assets/index.html -->', page = fs.readFileSync(path.join(here, 'index.html'), 'utf8');
if (!page.includes(mark)) throw new Error('no place for the scripts in web/index.html');
const html = page.replace(mark, scripts.join('\n'));
fs.writeFileSync(path.join(out, 'index.html'), html);

/* The files that the first screen needs are kept in the browser; the large ones only once they are used. */
const LATER = /^(ocr\/|words\.txt|cities\.txt|videos\/|sw\.js|\.nojekyll|fonts\/logo)/, files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.relative(out, path.join(f.parentPath, f.name)).split(path.sep).join('/')).sort();
const hash = createHash('sha256'); for (const f of files) if (!/^(videos\/|sw\.js)/.test(f)) hash.update(f).update(fs.readFileSync(path.join(out, f)));
const worker = fs.readFileSync(path.join(here, 'sw.js'), 'utf8');
const version = hash.update(worker).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(out, 'sw.js'), worker.replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(files.filter(f => !LATER.test(f)))));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('web version', version, 'in', out);
