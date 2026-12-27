const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}});const p=await(await b.newContext({viewport:{width:393,height:851},hasTouch:true,isMobile:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{if(!localStorage.settings)localStorage.setItem('settings',JSON.stringify({every:0}))});await p.goto('http://localhost:8123/');await p.waitForSelector('.post');await p.waitForTimeout(2500);
const ids=()=>p.evaluate(()=>[...document.querySelectorAll('#feed .post')].map(n=>n.dataset.post));let all=[],rep=0;
const add=l=>{l.forEach(i=>{if(all.includes(i))rep++;else all.push(i)})};add(await ids());
for(let r=0;r<8;r++){const old=await ids();if(r==3){await p.evaluate(()=>scrollTo(0,2500));await p.waitForTimeout(500);await p.click('#nav button:nth-child(1)');await p.waitForTimeout(400);}
 if(r==5){await p.reload();await p.waitForSelector('.post');}else await p.click('#nav button:nth-child(1)');
 await p.waitForTimeout(2600);const n=await ids();const kinds=await p.evaluate(()=>[...document.querySelectorAll('#feed .ph strong')].slice(0,3).map(x=>x.textContent));console.log(r,r==5?'restart':'refresh','old kept:',n.filter(x=>old.includes(x)).length,'posts',n.length,kinds.join(' / '),'y',await p.evaluate(()=>scrollY),'ptr',await p.evaluate(()=>document.querySelector('#ptr').offsetHeight));add(n);}
console.log('unique',all.length,'repeats',rep);
console.log('dua cycle no repeat:',await p.evaluate(async()=>{let s=new Set(),n=0;for(let i=0;i<16;i++){const x=await fetchFrom('morning');n++;s.add(x.id)}return s.size+'/'+n}));
await p.route(/raw\.github|jsdelivr|\/px\//,r=>r.abort());await p.evaluate(()=>{queue=[];scrollTo(0,0)});const o=await ids();await p.click('#nav button:nth-child(1)');await p.waitForTimeout(2500);console.log('offline refresh keeps feed',(await ids()).length>=o.length,await p.textContent('#toast'));console.log(errs);await b.close()})();
