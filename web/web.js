'use strict';
/* The web version: this file does in a browser what the Android shell (MainActivity.java) does on a phone.
   It is loaded before the shared interface in src/assets, which finds it as window.Native. */
(() => {
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full, or not allowed in this window */ } };
  const later = f => setTimeout(f, 0), BASE = new URL('./', document.baseURI).href;
  if (localStorage.getItem('asked') == null) write('asked', 1);            // a visitor sees the feed at once; the four questions are in Settings

  /* ---------- a phone-wide column on large screens ---------- */
  const COLUMN = 480, realWidth = () => document.documentElement.clientWidth;
  Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => Math.min(COLUMN, realWidth()) });
  addEventListener('pointerup', e => {                                     // stories: the left part of the column goes back
    if (realWidth() <= COLUMN || e.shifted || !e.target.closest || !e.target.closest('.sv') || e.target.closest('.sh')) return;
    e.stopImmediatePropagation();
    const n = new PointerEvent('pointerup', { bubbles: true, clientX: e.clientX - (realWidth() - COLUMN) / 2, clientY: e.clientY }); n.shifted = true; e.target.dispatchEvent(n);
  }, true);

  /* ---------- where the content comes from ---------- */
  /* HadeethEnc and Quran.com answer a website directly. YouTube does not, so the lists of Shorts are files of this
     site, made by web/videos.mjs; they are handed over in the form of YouTube's own page, which the interface reads. */
  const net = window.fetch.bind(window), DIRECT = { '/px/': 'https://hadeethenc.com/api/v1/', '/qc/': 'https://api.quran.com/api/v4/' }, lists = {};
  const listOf = id => lists[id] || (lists[id] = net(BASE + 'videos/' + id + '.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete lists[id]; throw e; }));
  const asPage = data => new Response('<script>var ytInitialData = ' + JSON.stringify({ list: data }) + ';</script>', { headers: { 'content-type': 'text/html' } });
  async function shorts(path) {
    const u = new URL(path, 'https://x'), m = /^\/ys\/channel\/(UC[\w-]{22})\/(shorts|search)$/.exec(u.pathname);
    if (!m) return new Response('', { status: 404 });
    const l = await listOf(m[1]);
    if (m[2] === 'shorts') return asPage(l.shorts.map(([v, t]) => ({ shortsLockupViewModel: { entityId: 'shorts-shelf-item-' + v, overlayMetadata: { primaryText: { content: t } } } })));
    return asPage((l.search[u.searchParams.get('query')] || []).map(([v, t]) => ({ videoRenderer: { videoId: v, title: { runs: [{ text: t }] }, navigationEndpoint: { url: '/shorts/' + v } } })));
  }
  window.fetch = (url, o) => {
    if (typeof url !== 'string' || url[0] !== '/') return net(url, o);
    if (url.startsWith('/ys/')) return shorts(url);
    if (url.startsWith('/yt/')) return Promise.resolve(new Response('', { status: 404 }));
    const site = DIRECT[url.slice(0, 4)];
    return net(site ? site + url.slice(4) : BASE + url.slice(1), o);
  };

  /* ---------- the service worker: photos, offline start, notifications ---------- */
  const sw = navigator.serviceWorker, canKeep = !!(sw && window.caches);
  if (sw) {
    sw.register(BASE + 'sw.js').then(() => sw.ready).then(r => { if (!sw.controller) r.active.postMessage('claim'); }).catch(() => 0);
    sw.addEventListener('message', e => { if (e.data && e.data.open) { opened = e.data.open; if (window.onOpened) onOpened(); } });
    const missed = new Set();                                              // pictures asked for before the worker was there
    document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && !sw.controller && /^\/(photos|thumbs)\//.test(i.getAttribute('src') || '')) missed.add(i); }, true);
    sw.addEventListener('controllerchange', () => { for (const i of missed) i.src = i.getAttribute('src'); missed.clear(); });
  }

  /* ---------- photos: kept in this browser only, never uploaded ---------- */
  let names = read('webPhotos', []), stop = false, busy = false;
  const box = () => caches.open('photos'), keepNames = () => write('webPhotos', names);
  const toBlob = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/jpeg', q));
  function scaled(img, w, h, k) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c; }
  async function addPhoto(file) {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url; await img.decode();
      const w = img.naturalWidth, h = img.naturalHeight, id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
      const name = id + (/screen[ _-]?shot/i.test((file.webkitRelativePath || '') + file.name) ? 's' : '') + '.jpg';
      const big = scaled(img, w, h, Math.min(1, w > h ? 2600 / w : 1080 / w, 2600 / h)), small = scaled(big, big.width, big.height, Math.min(1, 360 / big.width));
      const c = await box(), put = async (p, b) => c.put(p, new Response(b, { headers: { 'content-type': 'image/jpeg' } }));
      await put('/photos/' + name, await toBlob(big, .85)); await put('/thumbs/' + name, await toBlob(small, .8));
      return name;
    } finally { URL.revokeObjectURL(url); }
  }
  async function addFiles(files, folder) {
    const l = files.filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name));
    if (busy) return toast('The earlier pictures are still being added');
    if (!l.length) return folder ? onImport(0, 0, true, 'empty') : onPhotosAdded([]);
    busy = true; stop = false; const got = []; let full = false;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0);
    const many = l.length > 5;
    for (let i = 0; i < l.length && !stop; i++) {
      if (many && i % 5 === 0) onImport(i, l.length, false, '');
      try { const n = await addPhoto(l[i]); if (stop) break; names.unshift(n); keepNames(); got.push(n); } catch (e) { if (e && e.name === 'QuotaExceededError') { full = true; break; } }
    }
    busy = false; if (stop) return;
    if (many) onImport(got.length, got.length, true, full ? 'space' : got.length ? '' : 'empty'); else onPhotosAdded(got);
  }
  function choose(folder) {
    if (!canKeep) return toast('This browser window cannot keep pictures. Open the site in a normal window, not a private one.');
    const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'image/*';
    if (folder) i.webkitdirectory = true;
    i.onchange = () => addFiles([...i.files], folder); i.click();
  }

  /* ---------- prayer times: the same calculation as Prayer.java ---------- */
  /* Fajr angle, Isha angle, fixed Isha minutes after Maghrib (0 = use the angle), then minutes added to each of the six times. */
  const RULES = {
    mwl: [18, 17, 0, 0, 0, 1, 0, 0, 0], isna: [15, 15, 0, 0, 0, 1, 0, 0, 0], makkah: [18.5, 0, 90, 0, 0, 0, 0, 0, 0], egypt: [19.5, 17.5, 0, 0, 0, 1, 0, 0, 0],
    dubai: [18.2, 18.2, 0, 0, -3, 3, 3, 3, 0], kuwait: [18, 17.5, 0, 0, 0, 0, 0, 0, 0], qatar: [18, 0, 90, 0, 0, 0, 0, 0, 0], singapore: [20, 18, 0, 0, 0, 1, 0, 0, 0],
    turkey: [18, 17, 0, 0, -7, 5, 4, 7, 0], karachi: [18, 18, 0, 0, 0, 1, 0, 0, 0],
  };
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d));
  function julian(y, m, d) {
    if (m <= 2) { y--; m += 12; }
    const a = Math.trunc(y / 100);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + 2 - a + Math.trunc(a / 4) - 1524.5;
  }
  /* Declination in degrees and equation of time in minutes. */
  function sun(jd) {
    const t = (jd - 2451545) / 36525, l0 = 280.46646 + t * (36000.76983 + .0003032 * t), g = 357.52911 + t * (35999.05029 - .0001537 * t);
    const e = .016708634 - t * (.000042037 + .0000001267 * t), c = sin(g) * (1.914602 - t * (.004817 + .000014 * t)) + sin(2 * g) * (.019993 - .000101 * t) + sin(3 * g) * .000289;
    const om = 125.04 - 1934.136 * t, lon = l0 + c - .00569 - .00478 * sin(om), ob = 23 + (26 + (21.448 - t * (46.815 + t * (.00059 - t * .001813))) / 60) / 60 + .00256 * cos(om);
    const dec = deg(Math.asin(sin(ob) * sin(lon))), y = Math.tan(rad(ob / 2)) ** 2;
    return [dec, 4 * deg(y * sin(2 * l0) - 2 * e * sin(g) + 4 * e * y * sin(g) * cos(2 * l0) - .5 * y * y * sin(4 * l0) - 1.25 * e * e * sin(2 * g))];
  }
  /* When the sun stands at this altitude, before or after noon; NaN when it never does that day. */
  function sunAt(jd, lat, lng, alt, after) {
    let t = 720 - 4 * lng;
    for (let i = 0; i < 4; i++) {
      const s = sun(jd + t / 1440), h = deg(Math.acos((sin(alt) - sin(lat) * sin(s[0])) / (cos(lat) * cos(s[0]))));
      if (Number.isNaN(h)) return h;
      t = 720 - 4 * lng - s[1] + (after ? 4 : -4) * h;
    }
    return t;
  }
  /* Minutes after midnight, UTC. */
  function times(y, m, d, lat, lng, method, hanafi) {
    const jd = julian(y, m, d), p = RULES[method] || RULES.karachi, t = []; let noon = 720 - 4 * lng;
    for (let i = 0; i < 2; i++) noon = 720 - 4 * lng - sun(jd + noon / 1440)[1];
    const dec = sun(jd + noon / 1440)[0], asr = deg(Math.atan(1 / ((hanafi ? 2 : 1) + Math.tan(rad(Math.abs(lat - dec))))));
    t[2] = noon; t[1] = sunAt(jd, lat, lng, -.8333, false); t[4] = sunAt(jd, lat, lng, -.8333, true); t[3] = sunAt(jd, lat, lng, asr, true);
    t[0] = sunAt(jd, lat, lng, -p[0], false); t[5] = p[2] > 0 ? t[4] + p[2] : sunAt(jd, lat, lng, -p[1], true);
    /* Far from the equator twilight can last all night: then Fajr and Isha are kept to a share of the night. */
    const night = 1440 - (t[4] - t[1]), share = Math.abs(lat) > 48 ? night / 7 : night / 2;
    if (Number.isNaN(t[0]) || t[1] - t[0] > share) t[0] = t[1] - share;
    if (p[2] === 0 && (Number.isNaN(t[5]) || t[5] - t[4] > share)) t[5] = t[4] + share;
    return t.map((x, i) => Math.round(x + p[3 + i]));
  }
  window.prayerMinutes = times;                                            // for test/web.js
  let R = Object.assign({ method: 'karachi', hanafi: true, off: [], before: 0, daily: false, dailyAt: 420, notify: false, notes: [], plan: [] }, read('webPrayer', {}));
  const keep = () => write('webPrayer', R);
  const day = d => times(d.getFullYear(), d.getMonth() + 1, d.getDate(), R.lat, R.lng, R.method, R.hanafi).map(m => Number.isNaN(m) ? 0 : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + m * 60000);
  const daysFrom = (from, n) => Array.from({ length: n }, (_, k) => { const d = new Date(from); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return day(d); });

  /* ---------- notifications: only while the site is open, because there is no server behind it ---------- */
  const may = () => 'Notification' in window && Notification.permission === 'granted';
  const ask = async () => { try { return 'Notification' in window && await Notification.requestPermission() === 'granted'; } catch (e) { return false; } };
  let last = Date.now(), opened = new URLSearchParams(location.search).get('open') || '';
  async function show(title, body, tag, open = '') {
    if (!may()) return; const o = { body, tag, icon: BASE + 'icon-192.png', data: { open } };
    try { const r = sw && await sw.getRegistration(); if (r) await r.showNotification(title, o); else new Notification(title, o); } catch (e) { /* this browser does not show them */ }
  }
  setInterval(() => {
    const now = Date.now(), due = (t, late) => t > last && t <= now && now - t < late, LATE = 20 * 6e4, names = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const at = t => new Date(t).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
    if (R.notify && R.lat != null) for (const d of daysFrom(now - 864e5, 3)) d.forEach((t, i) => {
      if (i === 1 || !t || R.off.includes(i)) return;
      if (due(t, LATE)) show(names[i], at(t) + ' · ' + (R.city || ''), 'p' + t);
      if (R.before && due(t - R.before * 6e4, LATE)) show(`${names[i]} in ${R.before} minutes`, at(t) + ' · ' + (R.city || ''), 'b' + t);
    });
    if (R.daily) { const d = new Date(); d.setHours(0, R.dailyAt, 0, 0); if (due(+d, 3 * 36e5) && R.notes.length) { const n = R.notes.shift(); keep(); show(n.r, n.t, 'd' + +d); } }
    for (const x of R.plan) if (due(x.t, x.late || LATE)) show(x.title, x.text, 'x' + x.t, x.open);
    last = now;
  }, 15000);

  /* ---------- the rest of the phone's side ---------- */
  let lock = null, wantLock = false;
  const awake = async () => { try { if (wantLock && !lock && !document.hidden && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; if (!wantLock) lock.release(); } else if (!wantLock && lock) lock.release(); } catch (e) { lock = null; } };
  document.addEventListener('visibilitychange', awake);
  const copy = async t => {
    try { await navigator.clipboard.writeText(t); return; } catch (e) { /* older browser */ }
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
  };
  const quiet = e => { if (e && e.name !== 'AbortError') toast('This browser could not share it'); };
  window.Native = {
    listPhotos: () => JSON.stringify(names),
    pickPhotos: () => choose(false), pickFolder: () => choose(true), syncFolders() {},
    deletePhoto(n) { names = names.filter(x => x !== n); keepNames(); if (canKeep) box().then(c => { c.delete('/photos/' + n); c.delete('/thumbs/' + n); }); },
    clearPhotos() { stop = true; names = []; keepNames(); if (canKeep) caches.delete('photos'); },
    share(text) { if (navigator.share) navigator.share({ text }).catch(quiet); else copy(text).then(() => toast('Copied. Paste it where you want to send it.')); },
    copy,
    shareCards(json) {
      const files = JSON.parse(json).map((b, i) => new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], `islam-scroll-${Date.now()}-${i + 1}.jpg`, { type: 'image/jpeg' }));
      if (navigator.canShare && navigator.canShare({ files })) navigator.share({ files }).catch(quiet);
      else { for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } later(() => toast(files.length > 1 ? 'The pictures were saved to your downloads' : 'The picture was saved to your downloads')); }
      return true;
    },
    open(url) { if (url.startsWith('https://www.youtube.com/')) window.open(url, '_blank', 'noopener'); },
    buzz(ms) { if (navigator.vibrate) navigator.vibrate(Math.max(1, Math.min(400, ms))); },
    prayer: () => JSON.stringify({ notify: R.notify && may(), daily: R.daily && may(), dailyAt: R.dailyAt, before: R.before, off: R.off, ...(R.lat == null ? {} : { city: R.city, country: R.country, method: R.method, hanafi: R.hanafi, days: daysFrom(Date.now(), 2) }) }),
    prayerDays: (from, n) => JSON.stringify(R.lat == null ? [] : daysFrom(from, Math.min(n, 200))),
    setPrayer(json) { const o = JSON.parse(json); Object.assign(R, { lat: o.lat, lng: o.lng, city: o.city, country: o.country }); keep(); },
    setPrayerRule(method, hanafi) { Object.assign(R, { method, hanafi }); keep(); },
    setNotify: async on => { const ok = on && await ask(); R.notify = ok; keep(); onNotify(ok); },
    setExtras(off, before) { R.off = [...off].map(Number); R.before = before; keep(); },
    setDaily: async (on, at) => { R.dailyAt = at; const ok = on && await ask(); R.daily = ok; keep(); if (on) onDaily(ok); },
    dailyLeft: () => R.notes.length,
    addDaily(json) { R.notes = R.notes.concat(JSON.parse(json)).slice(0, 30); keep(); },
    setPlan(json) { R.plan = JSON.parse(json); keep(); },
    askNotify: async () => onPlan(await ask()),
    opened() { const s = opened; opened = ''; return s; },
    awake(on) { wantLock = on; awake(); },
    leave() { window.close(); later(() => toast('You can close this page now')); },
    locate() { if (!navigator.geolocation) return later(() => onPlace(null)); navigator.geolocation.getCurrentPosition(p => onPlace([p.coords.latitude, p.coords.longitude]), () => onPlace(null), { timeout: 15000, maximumAge: 6 * 36e5 }); },
    systemDark: () => matchMedia('(prefers-color-scheme:dark)').matches,
    bars(dark) { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#000000' : '#ffffff'; },
  };
})();
