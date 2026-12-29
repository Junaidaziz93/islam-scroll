'use strict';
/* Dhikr scenes: every tap counts one dhikr and moves a small picture on; at the goal the picture is complete.
   A scene shows the count and nothing else: it does not speak of a reward. People are drawn without faces. */
const SCENE_DHIKR = [5, 19, 3, 1, 2, 4, 6, 17];              // numbers in the list of adhkar; only those with a reference are used
const person = (x, y, s, robe, cls = '', cap = '#f4efe4') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}"><path d="M-10 0C-10-17-8-27 0-27S10-17 10 0Z" fill="${robe}"/><path d="M-3-26L0-6 3-26Z" fill="#0002"/><circle cy="-32" r="6.500" fill="#c98f65"/><path d="M-6.500-33a6.500 6.500 0 0 1 13 0Z" fill="${cap}"/></g></g>`;
const cloud = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="-26" cy="2" r="15"/><circle cx="-6" cy="-9" r="20"/><circle cx="18" cy="-3" r="17"/><rect x="-41" y="0" width="76" height="17" rx="8.500"/></g>`;
const grad = (id, ...c) => `<linearGradient id="${id}" x2="0" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
const stars = (n, h) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + 23) % 360}" cy="${(i * 53 + 11) % h}" r="${1 + i % 3 * .4}" fill="#fff" opacity="${.4 + i % 4 * .15}"/>`).join('');
const mosque = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0V-40H46V0Z" fill="${c}"/><path d="M-30-40C-34-62-10-70 0-84 10-70 34-62 30-40Z" fill="${d}"/><path d="M0-84V-94" stroke="${d}" stroke-width="2.500"/><path d="M3-103a6 6 0 1 0 3 8 5 5 0 1 1-3-8Z" fill="#e9c96b"/><path d="M58 0V-78H70V0ZM56-78L64-96 72-78ZM-70 0V-78H-58V0ZM-72-78L-64-96-56-78Z" fill="${c}"/><path d="M-9 0V-18a9 9 0 0 1 18 0V0ZM-34-8V-20a5 5 0 0 1 10 0V-8ZM24-8V-20a5 5 0 0 1 10 0V-8Z" fill="#0004"/></g>`;
const tree = (x, y, s, c = '#3f8f4f') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0L-2-26H2L3 0Z" fill="#7a5233"/><circle cy="-38" r="17" fill="${c}"/><circle cx="-11" cy="-28" r="11" fill="${c}"/><circle cx="11" cy="-28" r="11" fill="${c}"/><circle cx="-5" cy="-43" r="7" fill="#fff2"/></g>`;
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0C-1-20 3-34 2-52H6C7-34 5-20 4 0Z" fill="#8a6239"/><path d="M4-52C-10-66-24-58-28-44-18-52-8-52 4-50ZM4-52C18-66 32-58 36-44 26-52 16-52 4-50ZM4-52C-2-70-16-74-24-70-12-66-4-60 4-50ZM4-52C10-70 24-74 32-70 20-66 12-60 4-50Z" fill="#3c8c4c"/></g>`;
const flower = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-16M0-5C-6-6-8-10-8-12M0-7C6-8 8-12 8-14" stroke="#3f8f4f" stroke-width="2.200" fill="none" stroke-linecap="round"/><g fill="${c}"><circle cx="-4" cy="-19" r="4"/><circle cx="4" cy="-19" r="4"/><circle cy="-23" r="4"/><circle cy="-15" r="4"/></g><circle cy="-19" r="2.600" fill="#ffe08a"/></g>`;
const grass = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0C-7-6-10-9-12-11M-2 0C-2-8-3-12-5-16M3 0C3-8 5-11 7-15M7 0C7-5 10-8 13-9" stroke="#57a659" stroke-width="2.600" fill="none" stroke-linecap="round"/></g>`;
const wave = (y, c, k, o = 1) => `<g class="wv w${k}"><path d="M-60 ${y}${'q15-9 30 0t30 0'.repeat(9)}V340H-60Z" fill="${c}" opacity="${o}"/></g>`;
const all = (q, s) => [...q.querySelectorAll(s)];

/* n = name, w = wide places where a drop lands, s = the picture, go(q, p, k) = how it looks when p (0 to 1) is done; k = the same in 33 steps. */
const FLAMES = [[118, 152, 1], [176, 118, 1.15], [226, 152, 1], [148, 214, .8], [205, 214, .8], [294, 176, 1.25]];
const PLOTS = Array.from({ length: 33 }, (_, i) => { const row = i % 3, x = 18 + (i * 71) % 330; return [x, 236 + row * 32 + (i * 13) % 14, .8 + row * .22]; });
const ROAD = Array.from({ length: 33 }, (_, i) => { const t = i / 32; return [180 + Math.sin(t * 5.2) * 78 * (1 - t * .72), 306 - t * 150, 1 - t * .66]; });
const SCENES = {
  fire: { n: 'Put out the fire', drop: k => { const f = FLAMES[Math.min(5, Math.floor((k - 1) / 5.5))]; return [f[0], f[1] - 24]; },
    s: `${grad('fa', '#131c3a', '#33406b', '#7a5a68')}<rect width="360" height="330" fill="url(#fa)"/>${stars(22, 120)}<circle cx="306" cy="46" r="17" fill="#f6efcf"/><circle cx="299" cy="41" r="15" fill="#1b2547"/>
      <path d="M0 250Q90 206 190 232T360 218V330H0Z" fill="#26323a"/><path d="M0 268Q120 236 220 252T360 246V330H0Z" fill="#1f2a2a"/><path class="gr" d="M0 268Q120 236 220 252T360 246V330H0Z" fill="#3f7a4a"/>
      <circle class="glow" cx="180" cy="190" r="150" fill="url(#fg)"/><radialGradient id="fg"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
      <path d="M100 262V170H248V262Z" fill="#d8b487"/><path d="M84 174L174 108 264 174Z" fill="#8a4334"/><path d="M160 262V214a14 14 0 0 1 28 0V262Z" fill="#5d3a28"/><g class="win" fill="#ffd977"><rect x="116" y="192" width="28" height="26" rx="3"/><rect x="204" y="192" width="28" height="26" rx="3"/></g><path d="M130 192V218M116 205H144M218 192V218M204 205H232" stroke="#8a6239" stroke-width="2"/>
      ${tree(294, 256, 1.5, '#4b3b33')}<g class="gr">${tree(294, 256, 1.5)}</g>
      ${FLAMES.map(f => `<g transform="translate(${f[0]} ${f[1] + 18}) scale(${f[2]})"><g class="fl"><g class="fk"><path d="M0 0C-18 0-24-17-14-31-11-22-6-22-5-29-6-44 3-54 7-62 7-46 23-35 20-15 18-4 11 0 0 0Z" fill="#ff7a1a"/><path d="M0-1C-10-1-13-11-7-20-5-14-2-15-1-20 0-29 4-34 5-38 6-28 13-21 11-9 10-3 6-1 0-1Z" fill="#ffd04a"/></g></g></g>`).join('')}
      <g class="sm" fill="#dfe4ea"><circle cx="150" cy="120" r="10"/><circle cx="176" cy="96" r="14"/><circle cx="205" cy="116" r="9"/></g>
      <g class="late">${person(66, 282, 1.05, '#e9e2d0')}${person(88, 284, .95, '#6b86b8', '', '#6b86b8')}${person(105, 286, .62, '#d9a441')}</g>${cloud(180, 40, 1.35, '#8f9bb8')}`,
    go(q, p) { all(q, '.fl').forEach((f, i) => f.style.transform = `scale(${Math.max(0, Math.min(1, (i + 1) - p * 6))})`); all(q, '.gr').forEach(g => g.style.opacity = Math.max(0, p * 1.5 - .5)); q.querySelector('.glow').style.opacity = 1 - p; q.querySelector('.win').style.opacity = p < 1 ? .25 : 1; } },
  bridge: { n: 'Build the bridge',
    s: `${grad('ba', '#7cc4e8', '#cdebf5', '#fbe9cf')}<rect width="360" height="330" fill="url(#ba)"/><circle cx="292" cy="52" r="22" fill="#ffe08a"/>${cloud(96, 60, .9, '#ffffffd0')}${cloud(214, 38, .6, '#ffffffb0')}
      <path d="M0 200L70 128 128 186 196 112 276 190 360 130V330H0Z" fill="#9cc3b4"/>${wave(272, '#3f94bd', 1)}${wave(288, '#2f7da6', 2)}
      <path d="M0 196H92Q102 212 94 236T100 330H0Z" fill="#8c6a4b"/><path d="M0 196H92Q98 204 92 210H0Z" fill="#5fa45c"/><path d="M360 196H268Q258 212 266 236T260 330H360Z" fill="#80603f"/><path d="M360 196H268Q262 204 268 210H360Z" fill="#5fa45c"/>
      <g transform="translate(322 197) scale(.62)"><path d="M-34 0V-42H34V0Z" fill="#efd9b4"/><path d="M-44-40L0-74 44-40Z" fill="#a4513f"/><path d="M-8 0V-22a8 8 0 0 1 16 0V0Z" fill="#6a4630"/></g>${tree(24, 197, .95)}
      <path d="M92 200V162M268 200V162" stroke="#6a4630" stroke-width="5" stroke-linecap="round"/><path class="rope" d="M92 166Q180 206 268 166" pathLength="100" stroke="#6a4630" stroke-width="2.500" fill="none"/>
      ${Array.from({ length: 33 }, (_, i) => { const t = (i + .5) / 33; return `<g class="pk"><rect x="${(92 + i * 5.333).toFixed(1)}" y="${(198 + 56 * t * (1 - t)).toFixed(1)}" width="4.700" height="7" rx="1" fill="${i % 2 ? '#b98451' : '#a87341'}"/></g>`; }).join('')}
      ${person(292, 197, .8, '#7a5aa0', '', '#7a5aa0')}<g class="walk">${person(74, 197, .9, '#f1ead9')}</g><g class="walk k2">${person(56, 197, .55, '#d9603f')}</g>`,
    go(q, p, k) { all(q, '.pk').forEach((x, i) => x.classList.toggle('in', i < k)); q.querySelector('.rope').style.strokeDashoffset = 100 - 100 * p; } },
  clean: { n: 'Clean the window', drop: k => { const i = k - 1; return [58 + (i * 5 % 6) * 49, 44 + Math.floor(i / 6) * 44]; },
    s: `${grad('ca', '#6fc0ea', '#d6f0fa')}<rect width="360" height="330" fill="url(#ca)"/><circle cx="84" cy="70" r="24" fill="#ffe08a"/>${cloud(226, 50, .7, '#ffffffd8')}<path d="M0 236Q100 196 200 222T360 206V330H0Z" fill="#8fcb7c"/>${mosque(262, 240, .95, '#f3ead6', '#2f8f78')}<path d="M0 252Q120 226 230 246T360 238V330H0Z" fill="#62ad5c"/>${tree(66, 262, 1.1)}${tree(318, 262, .95)}${[34, 104, 140, 236, 272].map((x, i) => flower(x, 290 - i % 2 * 12, 1, ['#e8637a', '#f3a63c', '#b57ae0'][i % 3])).join('')}
      <rect class="dust" width="360" height="330" fill="#8d7a5c"/>${Array.from({ length: 33 }, (_, i) => { const x = 58 + (i * 5 % 6) * 49, y = 44 + Math.floor(i / 6) * 44, r = 25 + i * 7 % 10; return `<g class="gm"><path transform="translate(${x} ${y}) rotate(${i * 47})" d="M${-r} 0C${-r} ${-r} ${-r * .3} ${-r * .8} 0 ${-r * .9}S${r * 1.1} ${-r * .6} ${r} 0 ${r * .5} ${r} 0 ${r * .85} ${-r} ${r * .7} ${-r} 0Z" fill="${['#6e5a3f', '#7d6849', '#5f4e38'][i % 3]}" opacity=".88"/></g>`; }).join('')}
      <path d="M0 0H360V330H0ZM22 22V157H172V22ZM188 22V157H338V22ZM22 173V308H172V173ZM188 173V308H338V173Z" fill="#7b4e30" fill-rule="evenodd"/><path d="M22 22H172M188 22H338M22 173H172M188 173H338" stroke="#0003" stroke-width="4"/>
      <g class="late" fill="#fff"><path class="tw" d="M60 60l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z"/><path class="tw k2" d="M300 96l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><path class="tw" d="M130 220l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/></g>`,
    go(q, p, k) { all(q, '.gm').forEach((x, i) => x.style.opacity = i < k ? 0 : 1); q.querySelector('.dust').style.opacity = .5 * (1 - p); } },
  sea: { n: 'Reach the one at sea',
    s: `${grad('sa', '#273449', '#4a5d74', '#7b8a96')}${grad('sb', '#79c3ea', '#ffe2b0', '#ffc98a')}<rect width="360" height="330" fill="url(#sa)"/><g class="day"><rect width="360" height="330" fill="url(#sb)"/><circle cx="96" cy="176" r="30" fill="#ffd667"/></g>
      <g class="storm">${cloud(70, 48, 1.3, '#38455a')}${cloud(190, 34, 1.6, '#2f3b4e')}${cloud(310, 54, 1.3, '#38455a')}<path class="rn" d="${Array.from({ length: 34 }, (_, i) => `M${(i * 67) % 360} ${70 + (i * 41) % 130}l-6 17`).join('')}" stroke="#bcd0e6" stroke-width="1.800" opacity=".7"/></g>
      ${wave(208, '#3f7391', 1)}<g class="bob"><g class="saved">${person(292, 224, .95, '#d9603f', 'arm')}<path d="M292 200l12-15" stroke="#c98f65" stroke-width="4" stroke-linecap="round" class="hand"/></g><path d="M262 224H324" stroke="#8a6239" stroke-width="8" stroke-linecap="round"/><path d="M270 229H316" stroke="#6a4630" stroke-width="4" stroke-linecap="round"/></g>
      <g class="ship"><g class="bob k2"><path d="M30 162V214" stroke="#6a4630" stroke-width="4"/><path d="M33 164C62 176 66 196 62 210H33Z" fill="#f6efe0"/><path d="M27 170C12 180 6 196 6 210H27Z" fill="#e6dcc4"/>${person(12, 219, .85, '#3d6f8f')}<g class="late">${person(50, 219, .85, '#d9603f')}</g><path d="M-18 214H86C82 232 70 240 58 240H10C-4 240-14 230-18 214Z" fill="#9a5b35"/><path d="M-18 214H86L84 221H-16Z" fill="#c98a55"/><circle cx="82" cy="206" r="5" fill="#ffd977"/></g></g>
      ${wave(238, '#2f617f', 2, .96)}${wave(270, '#244f6a', 3)}`,
    go(q, p) { q.querySelector('.day').style.opacity = Math.max(0, p * 1.4 - .4); const s = q.querySelector('.storm'); s.style.opacity = 1 - p; q.querySelector('.ship').style.transform = `translateX(${-60 + p * 234}px)`; } },
  garden: { n: 'Make the desert green', drop: k => [PLOTS[k - 1][0], PLOTS[k - 1][1] - 12],
    s: `${grad('ga', '#f0b978', '#f9deb0', '#fbeccc')}${grad('gb', '#7ec8ec', '#d8f1f8')}<rect width="360" height="330" fill="url(#ga)"/><rect class="day" width="360" height="330" fill="url(#gb)"/><circle cx="300" cy="58" r="26" fill="#ffd667"/>
      <path d="M0 190Q80 150 170 184T360 164V330H0Z" fill="#e0ad6c"/><path d="M0 214Q110 188 210 210T360 200V330H0Z" fill="#d39c5a"/><g class="day"><path d="M0 190Q80 150 170 184T360 164V330H0Z" fill="#a5d08c"/><path d="M0 214Q110 188 210 210T360 200V330H0Z" fill="#7dbb68"/></g>
      <path class="crk" d="M40 250l20 10 8 18 24 6M150 240l16 14-6 18 20 14M250 246l-14 16 18 12-4 20M310 280l-16 8 6 16" stroke="#a87341" stroke-width="2.500" fill="none"/>
      ${PLOTS.map((o, i) => [o, i]).sort((a, b) => a[0][1] - b[0][1]).map(([o, i]) => `<g class="pl" data-i="${i}" style="transform-origin:${o[0]}px ${o[1]}px">${i % 8 === 7 ? palm(o[0], o[1], o[2] * .95) : i % 8 === 3 ? tree(o[0], o[1], o[2] * .9) : i % 2 ? flower(o[0], o[1], o[2] * 1.05, ['#e8637a', '#f3a63c', '#b57ae0', '#f2f2f2'][i % 4]) : grass(o[0], o[1], o[2])}</g>`).join('')}
      <g class="late"><path class="bird" d="M120 96q8-9 15 0 8-9 15 0M168 74q6-7 12 0 6-7 12 0M190 104q6-7 12 0 6-7 12 0" stroke="#4a5d74" stroke-width="2.800" fill="none" stroke-linecap="round"/>${person(196, 262, .95, '#f1ead9')}${person(220, 266, .6, '#3d8f7a')}</g>${cloud(150, 40, 1.25, '#fff')}`,
    go(q, p, k) { all(q, '.pl').forEach(x => x.classList.toggle('in', +x.dataset.i < k)); all(q, '.day').forEach(x => x.style.opacity = p); q.querySelector('.crk').style.opacity = 1 - p; } },
  road: { n: 'Light the way home',
    s: `${grad('ra', '#0d1430', '#1f2b55', '#3b3f6b')}${grad('rb', '#4d6fae', '#f0a987', '#ffd9a0')}<rect width="360" height="330" fill="url(#ra)"/>${stars(30, 130)}<rect class="day" width="360" height="330" fill="url(#rb)"/><path d="M0 168Q90 128 180 152T360 140V330H0Z" fill="#17203c"/><path d="M0 200Q100 160 200 172T360 168V330H0Z" fill="#111931"/>
      <path d="${'M' + ROAD.map(r => `${(r[0] - 30 * r[2]).toFixed(1)} ${r[1].toFixed(1)}`).join('L')}L${[...ROAD].reverse().map(r => `${(r[0] + 30 * r[2]).toFixed(1)} ${r[1].toFixed(1)}`).join('L')}Z" fill="#3d3a4c"/><path d="M118 330L${(ROAD[0][0] - 30).toFixed(1)} 305H${(ROAD[0][0] + 30).toFixed(1)}L262 330Z" fill="#3d3a4c"/>
      <g transform="translate(${ROAD[32][0].toFixed(1)} 158) scale(.8)"><path d="M-34 0V-40H34V0Z" fill="#8a7660"/><path d="M-44-38L0-70 44-38Z" fill="#5d3a34"/><g class="win" fill="#ffd977"><path d="M-8 0V-22a8 8 0 0 1 16 0V0Z"/><rect x="-27" y="-28" width="12" height="12" rx="2"/><rect x="15" y="-28" width="12" height="12" rx="2"/></g></g>
      ${ROAD.map((r, i) => [r, i]).reverse().map(([r, i]) => { const x = r[0] + (i % 2 ? 37 : -37) * r[2], y = r[1], s = r[2]; return `<g class="lp" data-i="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><circle class="lg" cy="-27" r="21" fill="#ffcf5c" opacity=".33"/><path d="M0 0V-20" stroke="#6f6a80" stroke-width="3"/><rect x="-5" y="-33" width="10" height="13" rx="3" fill="#4a4760"/><rect class="lg" x="-5" y="-33" width="10" height="13" rx="3" fill="#ffe08a"/></g>`; }).join('')}
      <g class="trav"><g class="step">${person(0, 0, 1.15, '#e9e2d0')}</g></g>`,
    go(q, p, k) { all(q, '.lp').forEach(x => x.classList.toggle('in', +x.dataset.i < k)); const r = ROAD[Math.max(0, k - 1)]; q.querySelector('.trav').style.transform = `translate(${r[0]}px,${r[1] + 6}px) scale(${r[2]})`; q.querySelector('.win').style.opacity = p < 1 ? .18 : 1; q.querySelector('.day').style.opacity = Math.max(0, p * 2 - 1) * .85; } },
};
const sceneArt = k => typeof SCENES[k].s === 'function' ? SCENES[k].s() : SCENES[k].s;
/* Ids inside a picture are made different in every copy, because several can be on one page. */
let sceneCopies = 0;
const sceneKeys = () => { const l = Object.keys(SCENES).filter(k => !S.sceneOff.includes(k)); return l.length ? l : Object.keys(SCENES); };
let scenesDone = load('scenes', { done: 0, line: [] });
/* The next picture: each comes once before one comes again. */
function nextScene(not) {
  const on = sceneKeys(); let l = scenesDone.line.filter(k => on.includes(k)); if (!l.length) l = on.map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  if (l[0] === not && on.length > 1) { if (l.length < 2) l.push(...on.filter(k => k !== not)); l.push(l.shift()); }
  const k = l.shift(); scenesDone.line = l; store('scenes', scenesDone); return k;
}
const dhikrList = async () => (await duaFile('Adhkar.json')).filter(x => SCENE_DHIKR.includes(x.id) && DUA_REF['a' + x.id]).sort((a, b) => SCENE_DHIKR.indexOf(a.id) - SCENE_DHIKR.indexOf(b.id));
async function scenePost(scene, id) {
  const l = await dhikrList(), on = l.filter(x => !S.sceneDhikrOff.includes(x.id)), from = on.length ? on : l;
  const x = id ? l.find(x => x.id === id) : rnd(2) && from.find(x => x.id === 5) || pick(from), k = scene || nextScene();      // istighfar has every second turn
  return { id: 'sc' + k + x.id, again: true, kind: 'scene', scene: k, ar: clean(x.arabic), ur: clean(x.translation_urdu), sub: SCENES[k].n, ref: DUA_REF['a' + x.id], more: 'The scene only shows your count' };
}
const sceneSeen = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('still', !e.isIntersecting)));
KINDS.scene = (p, post) => {
  const goal = S.sceneGoal, box = el('div', 'sc'), pic = el('div', 'scp'), num = el('b', '', '0'), bar = el('i'), left = el('small', '', 'of ' + goal), foot = el('div', 'scf'), tap = el('button', 'sct');
  tap.setAttribute('aria-label', 'Count one'); let n = 0, k = p.scene, svgEl;
  const draw = () => {
    const c = ++sceneCopies, s = sceneArt(k).replace(/id="(\w+)"/g, `id="$1_${c}"`).replace(/url\(#(\w+)\)/g, `url(#$1_${c})`), t = document.createElement('template');
    t.innerHTML = `<svg viewBox="0 0 360 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}<g class="drops"></g></svg>`; svgEl = t.content.firstChild; pic.replaceChildren(svgEl); look();
  };
  const look = () => {
    const q = n / goal; SCENES[k].go(svgEl, q, Math.round(q * 33)); num.textContent = n; bar.style.width = q * 100 + '%'; const end = n >= goal; box.classList.toggle('end', end);
    foot.replaceChildren(...(end ? [button('Again', () => { n = 0; draw(); }), button('Next scene', () => { k = nextScene(k); p.scene = k; p.sub = SCENES[k].n; const t = post && post.querySelector('.ph small'); if (t) t.textContent = p.sub; n = 0; draw(); })] : [el('span', '', n ? 'Say it once, tap once' : 'Say it, then tap')]));
  };
  const button = (t, f) => { const b = el('button', '', t); b.onclick = e => { e.stopPropagation(); f(); }; return b; };
  const drop = to => {
    const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'path'); g.setAttribute('d', 'M0-11C5-3 7 1 7 5A7 7 0 0 1-7 5C-7 1-5-3 0-11Z'); g.setAttribute('class', 'dr'); g.style.setProperty('--x', to[0] + 'px'); g.style.setProperty('--y', to[1] + 'px'); g.onanimationend = () => g.remove(); setTimeout(() => g.remove(), 1200); svgEl.querySelector('.drops').append(g);
  };
  tap.onclick = () => {
    if (n >= goal) return; n++; const end = n >= goal, s = SCENES[k], at = s.drop && s.drop(Math.max(1, Math.round(n / goal * 33))); if (at) drop(at);
    buzz(end ? 350 : 18); num.classList.remove('up'); void num.offsetWidth; num.classList.add('up');
    if (end) { scenesDone.done++; store('scenes', scenesDone); }
    look();
  };
  pic.append(); draw(); box.append(el('div', 'sch', el('div', 'ar', p.ar), el('div', 'ur', p.ur)), el('div', 'scw', pic, el('div', 'scn', num, left)), el('div', 'scb', bar), foot, tap); sceneSeen.observe(box); return box;
};
/* All scenes on one page, with the dhikr of one's choice. */
function openScenes() {
  const F = fullPage('Dhikr Scenes', btn('gear', 'Settings of the scenes', () => leaveTo(() => sectionOf('Dhikr scenes')))), at = { k: sceneKeys()[0], d: 5 }, place = el('div', 'card0'), said = el('div', 'opts pdx'), which = el('div', 'opts pdx'), total = el('p', 'note');
  const show = () => scenePost(at.k, at.d).then(p => { place.replaceChildren(KINDS.scene(p), el('p', 'meta pdx', p.ref)); count(); }, () => { const b = el('button', 'wide', 'Could not load. Try again'); b.onclick = start; place.replaceChildren(b); });
  const count = () => total.textContent = `Scenes completed: ${scenesDone.done}. A scene only shows your count; it does not stand for a reward.`;
  const chips = (box, l, key) => box.replaceChildren(...l.map(([v, t]) => { const b = el('button', 'chip' + (at[key] === v ? ' on' : ''), t); b.onclick = () => { at[key] = v; box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); show(); }; return b; }));
  const start = () => { place.replaceChildren(el('i', 'spin')); dhikrList().then(l => { chips(said, l.map(x => [x.id, clean(x.arabic)]), 'd'); show(); }, () => show()); };
  const groups = el('div', 'opts pdx'), group = n => { groups.replaceChildren(...SCENE_GROUPS.filter(x => sceneKeys().some(k => SCENES[k].g === x)).map(x => { const b = el('button', 'chip' + (x === n ? ' on' : ''), x); b.onclick = () => group(x); return b; })); chips(which, sceneKeys().filter(k => SCENES[k].g === n).map(k => [k, SCENES[k].n]), 'k'); };
  group(SCENES[at.k].g); F.append(place, el('h3', 'sec', 'Scene'), groups, el('div', 'gap8'), which, el('h3', 'sec', 'Dhikr'), said, total); place.addEventListener('click', () => setTimeout(count)); count(); start();
}
