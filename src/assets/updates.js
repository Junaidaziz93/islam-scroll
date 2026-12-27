'use strict';
/* New versions, for people who have the app as a file and not from a shop. The newest APK and latest.json lie in the branch "apk" of the
   public repository. The phone checks the file before it opens the installer, and Android itself accepts only the same signature. */
const LATEST = 'https://raw.githubusercontent.com/Junaidaziz93/islam-scroll/apk/latest.json', canUpdate = !!(N && N.version && N.update);
const mine = canUpdate ? N.version() : 0, upd = Object.assign({ told: 0, day: '', had: 0 }, load('update', {}));
let newer = null, updating = null;
async function lookForUpdate() {
  const j = await getJSON(LATEST + '?t=' + Math.floor(Date.now() / 6e5), 12000);
  if (!(j.code > 0 && /^[\w.-]+\.apk$/.test(j.file) && /^[0-9a-f]{64}$/.test(j.sha256))) throw new Error('unknown answer');
  newer = j.code > mine ? j : null; $('#gear').classList.toggle('dot', !!newer); return newer;
}
function updateSheet() {
  if (!newer) return; const j = newer, s = sheet('Islam Scroll ' + j.name + ' is here'), l = el('ul', 'ur upn'), b = el('button', 'wide main'), bar = el('i'), pct = el('div', 'upb', bar), note = el('p', 'note'), later = el('button', 'wide', 'Later');
  for (const t of (j.notes || []).slice(0, 8)) l.append(el('li', '', String(t))); if (l.children.length) s.append(l);
  s.append(pct, note, b, later); later.onclick = closeLayer;
  const say = (state, n) => {
    pct.hidden = state !== 'load'; b.disabled = state === 'load' || state === 'check'; bar.style.width = (n || 0) + '%';
    b.textContent = { load: `Downloading ${n || 0}%`, check: 'Checking the file', ready: 'Install', fail: 'Try again', bad: 'Try again' }[state] || 'Update';
    note.textContent = { ready: 'Press Install on the next screen. The first time, your phone may ask you to allow Islam Scroll to install apps.', fail: 'The download did not finish. Check your internet.', bad: 'The file was not complete, so it was not opened.' }[state] || `${(j.size / 1048576).toFixed(1)} MB. Your photos, saved posts and settings stay.`;
  };
  b.onclick = () => { updating = 'load'; say('load', 0); N.update(j.file, j.sha256, j.code); };
  updateSheet.say = (a, n) => { if (s.isConnected) say(a, n); }; say(updating || '', updateSheet.n);
}
window.onUpdate = (state, n) => { updating = state === 'fail' || state === 'bad' ? null : state; updateSheet.n = n; if (updateSheet.say) updateSheet.say(state, n); };
/* Told once a day at most, and never over something that is open. */
function offerUpdate() {
  if (!newer || upd.told === newer.code && upd.day === today()) return;
  if (page !== 'home' || $('#layer').children.length || document.hidden) return setTimeout(offerUpdate, 20000);
  Object.assign(upd, { told: newer.code, day: today() }); store('update', upd); updateSheet();
}
let lookedAt = 0;
function autoUpdate() { if (!canUpdate || !S.updates || document.hidden || Date.now() - lookedAt < 6 * 36e5) return; lookedAt = Date.now(); lookForUpdate().then(offerUpdate, () => { lookedAt = Date.now() - 5.5 * 36e5; }); }
function updateRow() {
  const d = el('div'), r = el('p', 'note', `You have version ${N.versionName()}.`);
  row(d, newer ? `Update to ${newer.name}` : 'Check now', 'Downloads from the page of the app on GitHub', () => {
    if (newer) return updateSheet(); r.textContent = 'Looking for a new version…';
    lookForUpdate().then(j => { if (j) updateSheet(); else r.textContent = `You have the newest version, ${N.versionName()}.`; }, () => r.textContent = 'Could not look for a new version. Check your internet.');
  }); d.append(r); return d;
}
if (canUpdate) {
  if (upd.had && upd.had < mine) setTimeout(() => toast('Updated to version ' + N.versionName()), 1500);
  if (upd.had !== mine) { upd.had = mine; store('update', upd); }
  setTimeout(autoUpdate, 4000); document.addEventListener('visibilitychange', autoUpdate);
}
