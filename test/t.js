const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}});
const x=await b.newContext({viewport:{width:393,height:851},deviceScaleFactor:2,hasTouch:true,isMobile:true,ignoreHTTPSErrors:false});
await x.addInitScript(()=>{window.__ph=[];window.Native={listPhotos:()=>JSON.stringify(window.__ph),pickPhotos(){window.__ph=['00000000-0000-0000-0000-00000000000a.jpg','00000000-0000-0000-0000-00000000000b.jpg'];setTimeout(()=>onPhotosAdded(window.__ph.slice()),50)},deletePhoto(n){window.__ph=window.__ph.filter(q=>q!==n)},share(t){window.__sh=t},copy(){},systemDark:()=>false,bars(){}}});
const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_FAILED|404|CORS/.test(m.text()))errs.push(m.text())});
const shot=n=>p.screenshot({path:`s_${n}.png`});const kids=()=>p.evaluate(()=>document.querySelector('#feed').children.length);
const t0=Date.now();await p.goto('http://localhost:8123/');await p.waitForSelector('.post',{timeout:40000});console.log('first post ms',Date.now()-t0);
await p.waitForTimeout(5000);await shot('home');const top0=await p.evaluate(()=>document.querySelector('.post').dataset.post),k0=await kids();
await p.waitForTimeout(11000);console.log('auto insert',top0!==await p.evaluate(()=>document.querySelector('.post').dataset.post),k0,await kids());
await p.evaluate(()=>scrollTo(0,1500));const y=await p.evaluate(()=>scrollY);await p.waitForTimeout(21000);console.log('scrolled stays',y,await p.evaluate(()=>scrollY),'pill',await p.textContent('#pill'),await p.isVisible('#pill'));await shot('scrolled');
await p.click('#pill');await p.waitForTimeout(600);console.log('after pill y',await p.evaluate(()=>scrollY));
// overflow check over many posts
for(let i=0;i<2;i++){await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(2500);}
console.log('overflowing slides',await p.evaluate(()=>[...document.querySelectorAll('.slide')].filter(s=>{const h=[...s.children].reduce((a,c)=>a+c.offsetHeight,0);return h>s.clientHeight-40||s.scrollWidth>s.clientWidth+1}).length),'of',await p.evaluate(()=>document.querySelectorAll('.slide').length),'posts',await kids());
console.log(await p.evaluate(()=>{const c={};document.querySelectorAll('#feed .ph strong').forEach(s=>c[s.textContent]=(c[s.textContent]||0)+1);return c}));
const ids=await p.evaluate(()=>[...document.querySelectorAll('#feed .post')].map(q=>q.dataset.post));console.log('dups',ids.length-new Set(ids).size);
const picks=await p.evaluate(()=>{const a=[...document.querySelectorAll('#feed .post')];const o={};a.forEach((n,i)=>{const k=n.querySelector('.ph strong').textContent;if(!(k in o))o[k]=i});return o});
let i=0;for(const k in picks){if(i>=9)break;await p.evaluate(j=>{document.querySelectorAll('#feed .post')[j].scrollIntoView();scrollBy(0,-54)},picks[k]);await p.waitForTimeout(250);await shot('p'+i++);}
await p.click('#nav button:nth-child(2)');await p.waitForTimeout(6000);await shot('explore');await p.click('.tile');await p.waitForTimeout(400);await shot('post');console.log('back1',await p.evaluate(()=>onBack()),'back2',await p.evaluate(()=>onBack()),'back3',await p.evaluate(()=>onBack()));
await p.click('#nav button:nth-child(3)');await p.waitForTimeout(1200);await shot('photo');
await p.click('.post .like');await p.click('.post .save');await p.waitForTimeout(200);
await p.click('#nav button:nth-child(4)');await p.waitForTimeout(400);await shot('profile');
await p.click('#gear');await p.waitForTimeout(500);await shot('settings');await p.click('.chip:has-text("Dark")');await p.click('.chip:has-text("5 sec")');await p.evaluate(()=>onBack());await p.click('#nav button:nth-child(1)');await p.waitForTimeout(700);await shot('dark');
await p.evaluate(()=>scrollTo(0,0));await p.click('.story:nth-child(3)');await p.waitForTimeout(5000);await shot('story');const s1=await p.evaluate(()=>document.querySelector('.sv .slide')?.textContent);await p.mouse.click(330,500);await p.waitForTimeout(3000);console.log('story advances',s1!==await p.evaluate(()=>document.querySelector('.sv .slide')?.textContent));await p.evaluate(()=>onBack());
await x.setOffline(true);await p.reload().catch(()=>{});await x.setOffline(false);
await p.route(/raw\.github|jsdelivr|\/px\//,r=>r.abort());await p.goto('http://localhost:8123/');await p.waitForTimeout(6000);await shot('offline');console.log('offline',await p.isVisible('#status'),await kids());
await p.unroute(/raw\.github|jsdelivr|\/px\//);const k=await kids();await p.waitForTimeout(16000);console.log('recovers',await p.isVisible('#status'),k,await kids());
console.log('errors',errs);await b.close();})().catch(e=>{console.error(e);process.exit(1)});
