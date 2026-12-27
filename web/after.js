'use strict';
/* The web version: loaded last. It changes the few pages of the shared interface that speak of a phone. */

/* ---------- photos ---------- */
addPhotos = function () {
  const s = sheet('Add photos'), one = (t, d, f) => { const b = el('button', 'row two', el('b', '', t), el('small', '', d)); b.onclick = () => { closeLayer(); f(); }; s.append(b); };
  one('Choose photos', 'Pick one or more pictures', () => N.pickPhotos());
  one('Choose a folder', 'Adds every picture in a folder, where the browser allows it', () => N.pickFolder());
  s.append(el('p', 'note', 'Your pictures stay in this browser. They are not uploaded, and nobody else who opens this site sees them. If you clear the data of the browser, they are gone from here.'));
};

/* ---------- settings ---------- */
const WEB_NOTE = 'On this website, notifications come only while it is open in the browser. For reminders that always come, use the Android app.';
const sectionsOfApp = sections;
sections = function () {
  return sectionsOfApp().map(([t, icon, small, items]) => {
    if (t === 'Videos') items = items.filter(x => x[0] !== 'Your own channels');       // a website cannot read YouTube by itself
    if (['Prayer and reminders', 'Durood', 'Special days and fasts'].includes(t)) items = [['', 'notification', () => el('p', 'note', WEB_NOTE)], ...items];
    return [t, icon, t === 'Videos' ? 'Channels, topics, sound, play by itself' : small, items];
  });
};
const BLOCKED = 'Notifications are off. If you want them, allow them for this site in the settings of the browser.';
window.onNotify = on => { P = prayer(); if (!on && $('.pt')) prayerSheet(); redoSettings(); toast(on ? 'On. Keep this site open in the browser to be notified.' : BLOCKED); };
window.onDaily = ok => { Q = prayer(); if (!ok) redoSettings(); toast(ok ? 'On. It comes at this time if the site is open.' : BLOCKED); };
window.onPlan = ok => toast(ok ? 'On. It comes at its time if the site is open.' : BLOCKED);

/* ---------- the back button of the browser ---------- */
/* One step is kept in the history, so that Back closes what is open instead of leaving the site. */
const armed = () => history.state && history.state.app;
const arm = () => { if (!armed()) history.pushState({ app: 1 }, ''); };
addEventListener('click', () => { if ($('#layer').children.length || page !== 'home') arm(); });
addEventListener('popstate', () => { if (!armed() && onBack() && ($('#layer').children.length || page !== 'home')) arm(); });

/* ---------- Shorts with sound ---------- */
/* Some browsers do not start a video with sound by itself. It then starts silent, and the speaker button turns the sound on. */
let stuck = null, stuckAt = 0;
setInterval(() => {
  const r = reelNow(); if (!r || !r.ready || !r.play || reels.paused || document.hidden || r.state === 1 || r.state === 3 || r.state === 0 || $('#layer').children.length) { stuck = null; return; }
  if (stuck !== r) { stuck = r; stuckAt = Date.now(); return; }
  if (Date.now() - stuckAt < 1500 || !S.reelSound) return;
  S.reelSound = false; reels.list.forEach(x => x.sound()); r.cmd('playVideo'); toast('Tap the speaker for sound');
}, 500);

/* ---------- mouse and keyboard ---------- */
document.addEventListener('wheel', e => {                                               // a mouse wheel moves rows of circles and chips sideways
  const b = e.target.closest && e.target.closest('#stories,#chips,.rc2'); if (!b || e.deltaX || b.scrollWidth <= b.clientWidth) return;
  b.scrollLeft += e.deltaY; e.preventDefault();
}, { passive: false });
const turn = (sl, d) => sl.scrollBy({ left: d * sl.clientWidth, behavior: 'smooth' });
if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.addEventListener('pointerover', e => {       // arrows on posts with several pages
  const m = e.target.closest && e.target.closest('.media'), sl = m && m.querySelector('.slides'); if (!sl || sl.children.length < 2 || m.querySelector('.arr')) return;
  for (const [c, d, t] of [['l', -1, 'Previous page'], ['r', 1, 'Next page']]) { const b = btn('back', t, () => turn(sl, d), 'arr ' + c); m.append(b); }
});
addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'Escape' && $('#layer').children.length) closeLayer();
  if (page === 'shorts' && !$('#layer').children.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); reelStep(e.key === 'ArrowDown' ? 1 : -1); }
});
