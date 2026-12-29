'use strict';
/* Instagram pages and posts, only in Instagram's own frames for other sites and apps: no login, and nothing is read out of them or kept.
   A page is shown as Instagram's card of it, with its newest posts; a single post is shown whole. */
const IG = 'https://www.instagram.com', IG_NAME = /^(?!\.)(?!.*\.\.)[A-Za-z0-9_.]{1,30}$/, IG_CODE = /^[\w-]{5,40}$/;
/* Pages whose account was confirmed by the official YouTube channel or by Youth Club's own site and posts, and whose card opens without a login (tried 2026-12-29). on = shown from the start. */
const INSTA = [
  { u: 'youthclubpk', n: 'Youth Club', on: 1 }, { u: 'yckarachi', n: 'Youth Club Karachi', on: 1 }, { u: 'rajaziaulhaq', n: 'Raja Zia ul Haq', on: 1 }, { u: 'tuahajalil', n: 'Tuaha Ibn Jalil', on: 1 }, { u: 'muhammmad_aliii', n: 'Muhammad Ali', on: 1 }, { u: 'abusaaddofficial', n: 'Abu Saad', on: 1 },
  { u: 'wajihuddin', n: 'Wajih Uddin', on: 1 }, { u: 'mugheerah_luqman', n: 'Mugheerah Luqman', on: 1 }, { u: 'mohsincheema', n: 'Mohsin Cheema', on: 1 }, { u: 'yasminmogahed', n: 'Yasmin Mogahed', on: 1 }, { u: 'understandquranacademy', n: 'Understand Al-Quran', on: 1 },
  { u: 'yaqeeninstitute', n: 'Yaqeen Institute' }, { u: 'noumanalikhan.bayyinah', n: 'Nouman Ali Khan' }, { u: 'freequraneducation', n: 'Free Quran Education' }, { u: 'one_islam_productions', n: 'One Islam Productions' }, { u: 'epicmasjid', n: 'EPIC Masjid' },
];
const instaPages = () => [...INSTA, ...S.instaPages], instaShown = () => instaPages().filter(p => S.instaPages.includes(p) ? !S.instaOff.includes(p.u) : p.on ? !S.instaOff.includes(p.u) : S.instaOn.includes(p.u));
const igLink = p => p.code ? `${IG}/p/${p.code}/` : `${IG}/${p.user}/`;

/* What a text or link means: { user }, { code } of one post, { share: true } for a short link that names neither, or null. */
function instaOf(s) {
  s = String(s).trim(); const m = /(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/([^\s?#]*)/i.exec(s);
  if (!m) { const u = s.replace(/^@/, ''); return IG_NAME.test(u) && !/\.(com|pk|org|net)$/i.test(u) ? { user: u.toLowerCase() } : null; }
  const a = m[1].split('/').filter(Boolean), i = a.findIndex(x => /^(p|reels?|tv)$/i.test(x));
  if (/^share$/i.test(a[0] || '')) return { share: true };
  if (i >= 0 && i < 2) return IG_CODE.test(a[i + 1] || '') ? { code: a[i + 1] } : null;
  if (!a[0] || /^(explore|accounts|stories|direct|about|legal|developer|web|s)$/i.test(a[0])) return null;
  return IG_NAME.test(a[0]) ? { user: a[0].toLowerCase() } : null;
}
/* The app can only judge a page by its name; what the page shows, a person has to look at. */
const IG_WORDS = /islam|muslim|quran|koran|hadith|hadees|hadis|sunnah|sunnat|seerah|seerat|allah|rasool|rasul|mufti|maulana|molana|moulana|shaykh|sheikh|masjid|mosque|tafs[ei]+r|ummah|dawah|tawheed|sahab[ai]|jannah|ramadan|ramzan|madrasa|jamia|nasheed|tilawat|bayyinah|makkah|madinah|namaz|zikr|dhikr|deeni|adhkar|azkar/i, IG_SHORT = /(^|[._\d])(dua|duas|deen|iman|imaan|imam|salah|bayan|sabr|taqwa|noor|hijab|ayah|surah)([._\d]|$)/i;
const IG_NEVER = /porn|sex|xxx|nude|nsfw|onlyfans|casino|gambl|betting|\bbet\d|lottery|vodka|whisky|whiskey|beer|escort|hentai|tarot|astrolog|horoscope|blackmagic|kaalajadu|kalajadu/i;
const igJudge = u => IG_NEVER.test(u) ? 'never' : INSTA.some(p => p.u === u) ? 'known' : IG_WORDS.test(u) || IG_SHORT.test(u) ? 'name' : 'unsure';

/* ---------- the frame ---------- */
const igFrames = new Set();
addEventListener('message', e => {
  if (e.origin !== IG) return; const f = [...igFrames].find(f => f.contentWindow === e.source); if (!f) return;
  let m; try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
  const h = m && m.details && +m.details.height; if (m && m.type === 'MEASURE' && h > 80) { f.style.height = Math.min(h, 1600) + 'px'; f.parentNode.classList.add('ok'); }
});
let igFrameNo = 0;
function igBox(p, seen) {
  const box = el('div', 'ig', el('i', 'spin')); let timer = 0;
  const fail = () => { if (box.classList.contains('ok') || !box.isConnected) return; const b = el('button', 'wide', 'Open in Instagram'); b.onclick = () => openInsta(p); box.classList.add('out'); box.replaceChildren(el('p', '', navigator.onLine ? 'Instagram did not show this here.' : 'No internet connection.'), b); if (seen) seen(false); };
  const start = () => {
    const f = el('iframe'), n = igFrameNo++; f.title = p.code ? 'Instagram post' : 'Instagram page of ' + p.user; f.allow = 'encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.scrolling = 'no'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `${IG}/${p.code ? 'p/' + p.code + '/embed/captioned' : p.user + '/embed'}/?cr=1&v=14&wp=${Math.round(box.clientWidth || 360)}&rd=${encodeURIComponent(location.origin)}#${encodeURIComponent(JSON.stringify({ ci: n, os: Math.round(performance.now()) }))}`;
    for (const x of igFrames) if (!x.isConnected) igFrames.delete(x);
    igFrames.add(f); box.append(f); timer = setTimeout(fail, 15000);
  };
  const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: '900px' }); o.observe(box); return box;
}
const openInsta = p => { if (N) N.open(igLink(p)); else open(igLink(p), '_blank', 'noopener'); };
KINDS.insta = p => igBox(p, () => { rest.insta = Date.now() + 18e5; });

/* ---------- in the feed: the page or post that was not shown for the longest time; the same one not twice in some hours ---------- */
let igAt = load('igAt', {});
async function instaPost() {
  const l = [...instaShown().map(x => ({ id: 'ig' + x.u, user: x.u, who: x.n })), ...S.instaPosts.map(x => ({ id: 'igp' + x.c, code: x.c, who: 'Instagram' }))].filter(x => Date.now() - (igAt[x.id] || 0) > (x.code ? 20 : 5) * 36e5);
  if (!l.length || !navigator.onLine) throw new Error('nothing from Instagram now');
  const first = Math.min(...l.map(x => igAt[x.id] || 0)), x = pick(l.filter(x => (igAt[x.id] || 0) === first)); igAt[x.id] = Date.now(); store('igAt', igAt);
  return { ...x, again: true, kind: 'insta', sub: x.user ? '@' + x.user : 'A post you added', ur: '', more: x.user && INSTA.some(p => p.u === x.user) ? 'Shown by Instagram' : 'Shown by Instagram, added by you' };
}
const instaChanged = () => { saveSettings(); delete rest.insta; requeue(p => p.kind !== 'insta'); };
function instaRemove(p) {
  if (p.code) S.instaPosts = S.instaPosts.filter(x => x.c !== p.code);
  else if (S.instaPages.some(x => x.u === p.user)) S.instaPages = S.instaPages.filter(x => x.u !== p.user);
  else { S.instaOn = S.instaOn.filter(u => u !== p.user); if (!S.instaOff.includes(p.user)) S.instaOff.push(p.user); }
  instaChanged(); document.querySelectorAll(`#feed [data-post="${CSS.escape(p.id)}"]`).forEach(n => n.remove()); toast(p.code ? 'Post removed' : 'This page will not come again');
}

/* ---------- adding: the app looks at the name, the person looks at the page ---------- */
function instaPage(back, given) {
  const F = pageFrom(back, 'Add from Instagram'), url = el('input', 'find'), look = el('button', 'wide main', 'Check'), msg = el('p', 'note c'), view = el('div', 'igv'), l = el('div', 'set');
  url.placeholder = 'Page link, @name, or link of a post'; url.inputMode = 'url'; url.autocapitalize = 'off'; url.setAttribute('autocorrect', 'off'); url.spellcheck = false;
  const draw = () => {
    const line = (t, small, p) => el('div', 'od', el('span', 'nm', t, el('small', '', small)), btn('x', 'Remove ' + t, () => { instaRemove(p); draw(); }));
    l.replaceChildren(...S.instaPages.map(x => line(x.n, 'Page', { id: 'ig' + x.u, user: x.u })), ...S.instaPosts.map(x => line('Post ' + x.c, 'Single post', { id: 'igp' + x.c, code: x.c })), el('p', 'note', 'Shortest way: in Instagram open a page or a post, tap Share and choose Islam Scroll. Private pages, and pages that do not allow it, cannot be shown. The app can only check the name of a page; it cannot read its posts, so please look at them yourself.'));
  };
  const check = () => {
    const x = instaOf(url.value); view.replaceChildren(); msg.textContent = '';
    if (!x) return msg.textContent = 'This is not the link or name of an Instagram page or post.';
    if (x.share) return msg.textContent = 'This short link does not say which page it is. In Instagram open the page itself and copy the link of the profile.';
    const known = x.user && INSTA.find(p => p.u === x.user), judged = x.user ? igJudge(x.user) : 'unsure';
    if (x.user ? S.instaPages.some(p => p.u === x.user) || known && instaShown().includes(known) : S.instaPosts.some(p => p.c === x.code)) return msg.textContent = 'This is already in your feed.';
    if (judged === 'never') return msg.textContent = 'This page cannot be added: its name does not fit an Islamic feed.';
    const tick = el('button', 'act', el('span', 'tick', svg('check')), el('span', 'actt', el('span', '', x.user ? 'I looked at its posts: this page is Islamic' : 'I looked at it: this post is Islamic'))), add = el('button', 'wide main', x.user ? 'Add this page' : 'Add this post'); let sure = judged === 'known';
    msg.textContent = { known: `${known && known.n}: this account was checked by us.`, name: `The name @${x.user} sounds Islamic. Look at its posts below too.`, unsure: x.user ? `From the name @${x.user} the app cannot tell that this page is Islamic. Look at its posts below.` : 'Look at the post below.' }[judged];
    add.disabled = !sure; tick.onclick = () => { sure = !sure; tick.classList.toggle('on', sure); add.disabled = !sure; };
    add.onclick = () => {
      if (!sure) return; const id = x.user ? 'ig' + x.user : 'igp' + x.code; delete igAt[id]; store('igAt', igAt); S.insta = true;
      if (known) { S.instaOff = S.instaOff.filter(u => u !== known.u); if (!known.on && !S.instaOn.includes(known.u)) S.instaOn.push(known.u); } else if (x.user) S.instaPages.push({ u: x.user, n: x.user }); else S.instaPosts.push({ c: x.code });
      instaChanged(); url.value = ''; view.replaceChildren(); msg.textContent = 'Added. It now comes in your feed.'; draw();
    };
    view.append(igBox(x), ...(judged === 'known' ? [] : [tick]), add);
  };
  look.onclick = check; url.onkeydown = e => { if (e.key === 'Enter') { url.blur(); check(); } };
  F.append(url, look, msg, view, el('h3', 'sec', 'Added by you'), l); draw(); if (given) { url.value = given; check(); }
}
/* A post tapped in a page's card: it opens here, whole, since Instagram itself would ask for a login. A second tap on the same post goes to Instagram. */
let igOpen = '';
function onInsta(link) {
  const x = instaOf(link); if (!x || !x.code || x.code === igOpen && document.querySelector('.igone')) return N && N.open(link);
  const f = $('#layer .find'), was = f && f.value, inAdd = !!$('#layer .igv'), more = btn('share', 'Share', () => { if (N) N.share(igLink(x)); });
  if ($('#layer').children.length && !inAdd && !document.querySelector('.igone')) return N && N.open(link);
  const back = inAdd ? () => instaPage(() => sectionOf('Instagram'), was) : document.querySelector('.igone') ? onInsta.back : () => {}; onInsta.back = back; igOpen = x.code;
  const F = pageFrom(back, 'Instagram post', more), b = el('button', 'wide', 'Open in Instagram'); b.onclick = () => openInsta(x); F.classList.add('igone'); F.append(igBox(x), b);
}
/* Something shared to this app from another one. */
function openShared(text) {
  const m = /https?:\/\/(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/\S*/i.exec(text); if (!m) return toast('Only links of Instagram pages and posts can be shared here');
  onClose = null; instaPage(() => sectionOf('Instagram'), m[0]);
}
