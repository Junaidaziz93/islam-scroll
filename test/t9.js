const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');const O=(process.env.OUT||'.')+'/v_';
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}});const x=await b.newContext({viewport:{width:393,height:851},deviceScaleFactor:1.5,hasTouch:true,isMobile:true,timezoneId:'Asia/Karachi',locale:'en-US'});const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message+(e.stack||'').split('\n')[1]));
await p.addInitScript(require('./nat.js'),['00000000-0000-0000-0000-00000000000a.jpg']);const S=n=>p.screenshot({path:O+n+'.png'});
await p.goto('http://localhost:8123/');await p.waitForSelector('.post',{timeout:25000}).catch(()=>console.log('NO POST'));console.log('errs',errs);await p.waitForTimeout(3000);await S('home');
for(let i=0;i<12;i++){await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(1500);}
console.log(JSON.stringify(await p.evaluate(()=>{const l=[...document.querySelectorAll('#feed .post')].map(n=>postOf.get(n));const c={};l.forEach(q=>c[q.src]=(c[q.src]||0)+1);return {n:l.length,uniq:new Set(l.map(q=>q.id)).size,c,acts:l.filter(q=>q.act).length,trans:[...new Set(l.filter(q=>q.audio).map(q=>q.more))]}})));
const shot=async(k,n)=>{const h=await p.evaluateHandle(k=>[...document.querySelectorAll('#feed .post')].find(n=>postOf.get(n).src===k),k);const e=h.asElement();if(!e)return console.log('none',k);await e.scrollIntoViewIfNeeded();await p.waitForTimeout(400);await e.screenshot({path:O+n+'.png'});};
for(const k of ['word','video','tasbih','remind','order'])await shot(k,k);
console.log('status hidden',await p.evaluate(()=>document.querySelector('#status').hidden),'learn',JSON.stringify(await p.evaluate(()=>[learn,khatm])));
console.log(errs);await b.close()})();
