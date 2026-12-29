'use strict';
/* The colours of the app: a colour for buttons and links, a background for light and one for dark, and ready-made themes of these.
   Green on white and green on black are the usual look of app.css (of web.css on the website). test/t29.js checks that everything stays readable. */
/* name, on a light background, on a dark background, second colour of the ring */
const ACCENTS = {
  green: ['Green', '#0b6e4f', '#4cc79b', '#22a37a'], teal: ['Teal', '#0b6b75', '#5fd0d8', '#2ba3ae'], blue: ['Blue', '#1d5fa8', '#7db4f0', '#4a90d9'], indigo: ['Indigo', '#3d46ad', '#a3abff', '#7a83e0'], purple: ['Purple', '#6b3fa0', '#bd9cf0', '#9a6bd0'], rose: ['Rose', '#b02a5b', '#f08fb0', '#dd6a90'],
  red: ['Red', '#b3261e', '#ff8f86', '#e0645c'], orange: ['Orange', '#a8460b', '#ffa366', '#e0813c'], brown: ['Brown', '#8a5414', '#e0b060', '#c08a3e'], olive: ['Olive', '#566510', '#c0d162', '#93a53a'], slate: ['Black and white', '#30383d', '#e3e8ea', '#7d888e'],
  gold: ['Gold', '#7a5b00', '#f2cc4d', '#c99a1a'], lime: ['Lime', '#3c6a00', '#a9e35c', '#74ad2a'], sky: ['Sky', '#00608f', '#70ceff', '#2c9ad6'], navy: ['Navy', '#1f3a6e', '#9fbaf5', '#4f72b8'], violet: ['Violet', '#5a2bcb', '#c6abff', '#8c66ee'], magenta: ['Magenta', '#971d80', '#f68fe2', '#cf55b8'],
  coral: ['Coral', '#a93a2c', '#ffa593', '#ec7763'], copper: ['Copper', '#87452a', '#eda981', '#bf7650'], berry: ['Berry', '#7a2048', '#f09cc2', '#b45082'], aqua: ['Aqua', '#00695c', '#6fe6cc', '#22a892'], stone: ['Stone', '#635238', '#dfcba6', '#a08a63'], steel: ['Steel', '#3d566a', '#abc5da', '#6d8ba3'],
};
/* name, background, text; where given: small text, lines, fields. The rest is mixed from the first two. */
const PAPERS = {
  white: ['White', '#ffffff', '#0f1412', '#6d7672', '#e4e8e6', '#f1f4f2'], paper: ['Paper', '#faf5e9', '#2a2217', '#75695a', '#e6dcc6', '#f0e8d5'], grey: ['Grey', '#eceff1', '#0f1412', '#5d676c', '#d5dbde', '#dfe4e7'], blush: ['Pink', '#fdeef1', '#2b1219', '#7d626a', '#f0d3da', '#f8dfe5'], mint: ['Mint', '#e8f5ee', '#0f2219', '#566f63', '#cbe3d6', '#d8ece1'],
  sky: ['Sky blue', '#e7f1fb', '#0f1d2b', '#566a7d', '#c9dcee', '#d6e6f6'], lilac: ['Lilac', '#f2edfb', '#1d1430', '#6b6180', '#dcd1ef', '#e6def5'], sand: ['Sand', '#f1e4cd', '#2c2112', '#6f5f45', '#dccba9', '#e7d7ba'], peach: ['Peach', '#ffeee0', '#2e1a0c', '#7c6350', '#f2d6c0', '#fae0cd'],
  ivory: ['Ivory', '#fffdf3', '#23200f'], pistachio: ['Pistachio', '#eff6db', '#1b2309'], foam: ['Sea foam', '#dcf3f0', '#08231f'], ice: ['Ice', '#f0f8fd', '#0c1f2b'], butter: ['Butter', '#fff5cc', '#292003'], rosewater: ['Rose water', '#fae2e2', '#2c1112'], mistlilac: ['Evening mist', '#e8e7f3', '#17162a'], clay: ['Clay', '#f5e0d4', '#2d160b'],
  pebble: ['Pebble', '#e7e4dc', '#201d15'], cornflower: ['Cornflower', '#e0e5fc', '#101736'], wheat: ['Wheat', '#f6e6bf', '#2a2006'], sage: ['Sage', '#dee8d7', '#14210f'],
};
const NIGHTS = {
  black: ['Black', '#000000', '#f3f6f4', '#9aa5a0', '#232826', '#181c1a'], grey: ['Dark grey', '#1b1e20', '#f3f6f4', '#a5adb1', '#34393c', '#282c2f'], navy: ['Dark blue', '#0e1726', '#f3f6f4', '#9dabbf', '#25334a', '#1a2639'], forest: ['Forest', '#0c1f17', '#eef6f1', '#9ab3a6', '#21392e', '#163024'], wine: ['Wine', '#260d15', '#faeef1', '#c4a0aa', '#45202b', '#371722'],
  plum: ['Plum', '#1d1230', '#f4effb', '#b3a4cc', '#37264f', '#2a1c42'], coffee: ['Coffee', '#231a13', '#f8f1ea', '#bfaa98', '#413328', '#33271d'], ocean: ['Deep sea', '#06212a', '#ebf6f8', '#94b4bd', '#173b46', '#0e2f3a'], slate: ['Slate', '#27313a', '#f2f5f7', '#b1bdc7', '#414e59', '#35414b'],
  midnight: ['Midnight', '#040a1b', '#edf2fb'], emerald: ['Emerald', '#032a1f', '#e9f8f1'], maroon: ['Maroon', '#34090c', '#fdeeee'], indigo: ['Indigo', '#16143f', '#f0efff'], lagoon: ['Lagoon', '#083031', '#e8f8f7'], moss: ['Moss', '#1e2210', '#f4f6e8'], espresso: ['Espresso', '#140e0a', '#f7f0ea'], aubergine: ['Aubergine', '#2c0f2f', '#fbeffc'],
  storm: ['Storm', '#1c2833', '#eff5fa'], clay: ['Red clay', '#311a10', '#fcf1eb'], charcoal: ['Charcoal', '#111213', '#f2f3f4'], royal: ['Royal blue', '#0d1d50', '#eef2ff'],
};
/* Ready-made themes: name, light or dark, colour of the app, background. The first of each kind are those of BitBite. */
const THEMES = [
  ['Islam Scroll', 'light', 'green', 'white'], ['Paper', 'light', 'brown', 'paper'], ['Sky', 'light', 'blue', 'sky'], ['Rose garden', 'light', 'rose', 'blush'], ['Mint', 'light', 'teal', 'mint'], ['Lavender', 'light', 'purple', 'lilac'], ['Peach', 'light', 'orange', 'peach'], ['Desert', 'light', 'red', 'sand'],
  ['Mist', 'light', 'indigo', 'grey'], ['Olive garden', 'light', 'olive', 'paper'], ['Newspaper', 'light', 'slate', 'white'], ['Cherry', 'light', 'red', 'white'], ['Ocean day', 'light', 'teal', 'white'], ['Spring', 'light', 'green', 'mint'], ['Old book', 'light', 'slate', 'sand'],
  ['Morning light', 'light', 'gold', 'ivory'], ['Sunrise', 'light', 'coral', 'butter'], ['Pistachio', 'light', 'lime', 'pistachio'], ['Turquoise tile', 'light', 'aqua', 'foam'], ['Clear water', 'light', 'sky', 'ice'], ['Rose water', 'light', 'berry', 'rosewater'], ['Evening mist', 'light', 'violet', 'mistlilac'], ['Clay house', 'light', 'copper', 'clay'],
  ['Pebble', 'light', 'stone', 'pebble'], ['Cornflower', 'light', 'navy', 'cornflower'], ['Wheat field', 'light', 'olive', 'wheat'], ['Sage', 'light', 'green', 'sage'], ['Date palm', 'light', 'brown', 'pistachio'], ['Saffron', 'light', 'orange', 'ivory'], ['Pomegranate', 'light', 'berry', 'white'], ['Jasmine', 'light', 'lime', 'ivory'],
  ['Marble', 'light', 'steel', 'pebble'], ['Blue pottery', 'light', 'navy', 'white'], ['Orchid', 'light', 'magenta', 'lilac'], ['Fig', 'light', 'purple', 'pebble'], ['Apricot', 'light', 'copper', 'peach'], ['Lemon', 'light', 'aqua', 'butter'], ['Winter', 'light', 'steel', 'ice'], ['Terracotta', 'light', 'coral', 'clay'], ['Violet', 'light', 'violet', 'white'],
  ['Black', 'dark', 'green', 'black'], ['Midnight blue', 'dark', 'blue', 'navy'], ['Black and gold', 'dark', 'brown', 'black'], ['Dark purple', 'dark', 'purple', 'plum'], ['Night rose', 'dark', 'rose', 'wine'], ['Forest', 'dark', 'olive', 'forest'], ['Coffee', 'dark', 'orange', 'coffee'], ['Deep sea', 'dark', 'teal', 'ocean'],
  ['Dark grey', 'dark', 'slate', 'grey'], ['Slate', 'dark', 'indigo', 'slate'], ['Black and red', 'dark', 'red', 'black'], ['Emerald', 'dark', 'green', 'forest'], ['Night sky', 'dark', 'purple', 'navy'], ['Chocolate', 'dark', 'brown', 'coffee'], ['Neon', 'dark', 'rose', 'black'],
  ['Moonlight', 'dark', 'steel', 'midnight'], ['Golden dome', 'dark', 'gold', 'emerald'], ['Stars', 'dark', 'gold', 'midnight'], ['Maroon and gold', 'dark', 'gold', 'maroon'], ['Lapis', 'dark', 'sky', 'royal'], ['Lagoon', 'dark', 'aqua', 'lagoon'], ['Moss', 'dark', 'lime', 'moss'], ['Night coffee', 'dark', 'copper', 'espresso'],
  ['Aubergine', 'dark', 'magenta', 'aubergine'], ['Storm', 'dark', 'sky', 'storm'], ['Red clay', 'dark', 'coral', 'clay'], ['Charcoal', 'dark', 'stone', 'charcoal'], ['Royal gold', 'dark', 'gold', 'royal'], ['Violet night', 'dark', 'violet', 'indigo'], ['Lantern', 'dark', 'orange', 'espresso'], ['Black and lime', 'dark', 'lime', 'black'],
  ['Black and sky', 'dark', 'sky', 'black'], ['Black and violet', 'dark', 'violet', 'black'], ['Dark cedar', 'dark', 'stone', 'forest'], ['Night berry', 'dark', 'berry', 'plum'], ['Dusk', 'dark', 'coral', 'indigo'], ['Northern light', 'dark', 'aqua', 'midnight'], ['Embers', 'dark', 'red', 'espresso'], ['Dark olive', 'dark', 'olive', 'moss'], ['Ash', 'dark', 'navy', 'charcoal'],
];
const mixed = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const groundOf = (dark, k) => { const g = dark ? NIGHTS[k] || NIGHTS.black : PAPERS[k] || PAPERS.white, [n, bg, ink] = g; return g[3] ? g.slice(1) : [bg, ink, mixed(bg, ink, dark ? .66 : .68), mixed(bg, ink, dark ? .16 : .12), mixed(bg, ink, dark ? .09 : .06)]; };
const accentNow = () => ACCENTS[S.accent] || ACCENTS.green;

function theme() {
  const r = page === 'shorts', dark = r || darkNow(), t = dark ? 'dark' : 'light', k = r ? 'black' : dark ? S.night : S.paper, d = document.documentElement.dataset, st = document.documentElement.style;
  if (d.theme === t && d.ground === k && d.accent === S.accent) return;
  const again = S.colors === 'theme' && d.accent && d.accent !== S.accent; d.theme = t; d.ground = k; d.accent = S.accent;
  const g = groundOf(dark, k), a = accentNow(), own = dark ? k !== 'black' : k !== 'white', c = a[dark ? 2 : 1], web = !!$('link[href*="web.css"]'), put = (n, v) => v ? st.setProperty('--' + n, v) : st.removeProperty('--' + n);
  const set = own ? { bg: g[0], ink: g[1], mute: g[2], line: g[3], soft: g[4] } : {}; if (web && own) { set.page = g[0]; set.bg = dark ? g[4] : mixed(g[0], '#ffffff', .55); set.soft = dark ? g[3] : g[4]; }
  if (web && S.accent !== 'green') set.head = mixed(a[1], '#000000', dark ? .72 : .5);
  for (const n of ['bg', 'ink', 'mute', 'line', 'soft', 'page', 'head']) put(n, set[n]);
  put('accent', S.accent === 'green' ? '' : c); put('ring', S.accent === 'green' ? '' : `conic-gradient(from 200deg,${a[1]},${a[3]},#d9a62e,#e9c96b,${a[1]})`);
  if (again) { redraw(); $('#grid').replaceChildren(); } if (N) { if (N.barsOf) N.barsOf(g[0], dark); else N.bars(dark); }
}
const phoneDark = () => N ? N.systemDark() : matchMedia('(prefers-color-scheme:dark)').matches;
const darkNow = () => S.theme === 'phone' ? !!phoneDark() : S.theme === 'auto' ? isNight() : S.theme === 'dark';
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (S.theme === 'phone') theme(); });

/* ---------- choosing ---------- */
const isTheme = ([, m, a, g]) => S.theme === m && S.accent === a && (m === 'dark' ? S.night : S.paper) === g;
const themeName = () => { const t = THEMES.find(isTheme); return t ? t[0] : 'Your own colours'; };
function themeTile(t, done) {
  const [n, m, a, k] = t, dark = m === 'dark', [bg, ink] = groundOf(dark, k), pic = el('span', 'thp', el('i'), el('u'), el('u'), el('em')), b = el('button', isTheme(t) ? 'on' : '', pic, el('b', '', n));
  pic.style.cssText = `background:${bg};--i:${ink};--a:${ACCENTS[a][dark ? 2 : 1]}`; b.setAttribute('aria-pressed', isTheme(t));
  b.onclick = () => { S.theme = m; S.accent = a; S[dark ? 'night' : 'paper'] = k; saveSettings(); theme(); done(b); }; return b;
}
let themeShow = 'All';
function themesPage(back) {
  const F = pageFrom(back, 'Themes'), chips = el('div', 'opts'), g = el('div', 'ths');
  const draw = () => {
    chips.replaceChildren(...['All', 'Light', 'Dark'].map(n => { const b = el('button', 'chip' + (n === themeShow ? ' on' : ''), n); b.setAttribute('aria-pressed', n === themeShow); b.onclick = () => { themeShow = n; draw(); }; return b; }));
    g.replaceChildren(...THEMES.filter(t => themeShow === 'All' || t[1] === themeShow.toLowerCase()).map(t => themeTile(t, b => [...g.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }))));
  };
  draw(); F.append(el('div', 'set', chips, g)); const on = g.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function swatches(list, now, set) {
  const box = el('div', 'opts sw');
  for (const [k, [n, c]] of Object.entries(list)) {
    const b = el('button', 'chip' + (k === now ? ' on' : ''), el('i', ''), el('span', '', n)); b.firstChild.style.background = c; b.setAttribute('aria-pressed', k === now);
    b.onclick = () => { [...box.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); set(k); saveSettings(); }; box.append(b);
  }
  return box;
}
