// 2.3: topics that people add themselves. Runs against srv.js.
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');const O=(process.env.OUT||'.')+'/t_';
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}});const x=await b.newContext({viewport:{width:393,height:851},deviceScaleFactor:1.2,hasTouch:true,isMobile:true,timezoneId:'Asia/Karachi',locale:'en-US',colorScheme:'light'});const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message+(e.stack||'').split('\n')[1]));p.setDefaultTimeout(12000);
const T=(n,v)=>console.log(v===true?'ok  ':'FAIL',n,v===true?'':JSON.stringify(v));const ev=(f,a)=>p.evaluate(f,a);const names=()=>ev(()=>[...document.querySelectorAll('#stories .story')].map(n=>n.textContent));
await p.addInitScript(require('./nat.js'),[]);await p.goto('http://localhost:8123/');await p.waitForSelector('.post',{timeout:25000});
await p.click('#gear');await p.click('.sr:has-text("Circles at the top")');await p.waitForSelector('.od');
const add=async t=>{await p.click('#layer button:has-text("Add your own topic")');await p.fill('#layer .find >> nth=0',t);await p.waitForTimeout(900)};const pick1=()=>p.click('#layer .tp .row >> nth=0').catch(()=>p.click('#layer .tp button >> nth=0'));
await add('सब्र');await p.screenshot({path:O+'a.png'});console.log((await p.textContent('.tp')).slice(0,300));await p.waitForTimeout(100);await p.screenshot({path:O+'b.png'});await p.click('#layer .wide.main');await p.waitForSelector('.od');T('first circle',(await names())[0]==='Patience');
const w=await ev(()=>S.topics[0].w);T('sabr words',w.includes('صبر')||w);
for(const t of ['rizq','walidain']){await add(t);await p.click('#layer .wide.main');await p.waitForSelector('.od')}T('three topics',await ev(()=>S.topics.length)===3);
await add('qwrtpx');T('nothing found',/no|not/i.test(await p.textContent('.tp')));await p.click('.full header button');
await p.waitForSelector('.od');const n0=await names();await p.click('.od .dn >> nth=0');const n1=await names();T('moved down',n1[1]===n0[0]&&n1[0]===n0[1]);
const g=await p.$('.od .grip'),r=await g.boundingBox();await p.mouse.move(r.x+8,r.y+8);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(r.x+8,r.y+8+i*13);await p.mouse.up();const n2=await names();T('dragged',n2[0]!==n1[0]||n2);
await p.click('.od .tg >> nth=0');T('hidden',(await names()).length===n2.length-1);await p.click('.od .tg >> nth=0');T('shown again',(await names()).join()===n2.join());
const n3=await names();await p.reload();await p.waitForSelector('.post');T('kept after restart',(await names()).join()===n3.join());
T('its posts',await ev(async()=>{const id=S.topics[0].id,l=[];for(let i=0;i<8;i++)l.push(await fetchFrom(id));return l.every(q=>q&&q.ref&&SRC[q.src]&&!q.src.startsWith('my'))&&new Set(l.map(q=>q.id)).size===8||l.map(q=>q&&q.id)}));
await p.click(`#stories .story:has-text("${n3.find(t=>/Patience|صبر|सब्र/.test(t))}")`);await p.waitForTimeout(3500);await p.screenshot({path:O+'story.png'});await ev(()=>closeLayer());
await ev(()=>circlesPage(()=>closeLayer()));await ev(()=>topicPage(S.topics[0],()=>closeLayer()));await p.click('#layer button:has-text("Remove")');T('removed',await ev(()=>S.topics.length===2&&!document.querySelector('#feed .bad')));
await ev(()=>{resetSheet()});await p.click('.sheet .row >> nth=0');T('reset keeps topics and channels',await ev(()=>S.topics.length)===2);console.log(errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
