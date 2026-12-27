/* Draws made-up phone screenshots of dua pictures in different apps, and records where the dua is. */
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');const fs=require('fs');
const AR='اَللّٰهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ',UR='اے اللہ! میں تجھ سے دنیا اور آخرت میں معافی اور عافیت کا سوال کرتا ہوں';
const st=(c,b='transparent')=>`<div style="height:30px;padding:0 14px;display:flex;justify-content:space-between;align-items:center;color:${c};background:${b};font:600 12px sans-serif"><span>9:41</span><span>▲ ◢ 82%</span></div>`;
const nav=(c,b='transparent')=>`<div style="position:absolute;bottom:0;left:0;right:0;height:42px;background:${b};color:${c};display:flex;justify-content:space-around;align-items:center;font:16px sans-serif"><span>|||</span><span>◯</span><span>‹</span></div>`;
const pic=(css,h,extra='')=>`<div class="T" style="${css};height:${h}px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:20px;box-sizing:border-box;position:relative;overflow:hidden">${extra}<div style="font:26px/1.9 Ar">${AR}</div><div style="font:16px/2.2 Ur">${UR}</div></div>`;
const head=(c,t='islamic.duas')=>`<div style="display:flex;gap:10px;align-items:center;padding:10px 12px;color:${c};font:600 13px sans-serif"><span style="width:32px;height:32px;border-radius:50%;background:#c63"></span>${t}<span style="margin-left:auto">⋮</span></div>`;
const act=c=>`<div style="padding:10px 12px;color:${c};font:20px sans-serif">♡ ◯ ➤<span style="float:right">⚑</span></div><div style="padding:0 12px;color:${c};font:13px/1.5 sans-serif"><b>1,204 likes</b><br><b>islamic.duas</b> Read this dua daily and share it<br><span style="opacity:.6">View all 32 comments<br>2 hours ago</span></div>`;
const bar=(c,t)=>`<div style="height:52px;display:flex;align-items:center;padding:0 14px;color:${c};font:600 17px sans-serif;box-sizing:border-box">← &nbsp; ${t}<span style="margin-left:auto">⋮</span></div>`;
const G='background:linear-gradient(160deg,#0b5d4a,#0d3b3a);color:#fff',P='background:url(/p.jpg) center/cover;color:#fff',L='background:#f6edd8;color:#3a2a10',W='background:#fff;color:#111',K='background:#000;color:#fff';
const S={
 insta_dark_pic:['#fff',st('#111')+bar('#111','Posts')+head('#111')+pic(G,400)+act('#111')+nav('#333')],
 insta_photo_bg:['#fff',st('#111')+bar('#111','Posts')+head('#111')+pic(P,360)+act('#111')+nav('#333')],
 insta_night:['#000',st('#fff')+bar('#fff','Posts')+head('#fff')+pic(L,420)+act('#fff')+nav('#ccc')],
 insta_white_pic:['#fff',st('#111')+bar('#111','Posts')+head('#111')+pic(W,380)+act('#111')+nav('#333')],
 whatsapp_view:['#000',st('#fff')+bar('#fff','Ali Bhai')+`<div style="height:110px"></div>`+pic(G,360)+`<div style="position:absolute;bottom:60px;left:0;right:0;color:#fff;text-align:center;font:14px sans-serif">↩ Reply</div>`+nav('#ccc')],
 gallery_view:['#fff',st('#111')+bar('#111','17 March')+`<div style="height:90px"></div>`+pic(L,430)+`<div style="position:absolute;bottom:52px;left:0;right:0;display:flex;justify-content:space-around;font:18px sans-serif"><span>♡</span><span>✎</span><span>⇪</span><span>🗑</span></div>`+nav('#333')],
 facebook_card:['#fff',st('#111')+bar('#111','facebook')+head('#111','Daily Duas')+`<div style="padding:4px 12px;font:14px/1.4 sans-serif">Must read this every morning</div>`+`<div style="margin:0 14px">${pic(G+';border-radius:12px',370)}</div>`+act('#111')+nav('#333')],
 two_pics:['#fff',st('#111')+bar('#111','Posts')+pic(G,280)+`<div style="padding:10px 12px;font:20px sans-serif">♡ ◯ ➤</div>`+pic(P,290)+nav('#333')],
 text_page:['#fff',st('#111')+bar('#111','Duas')+`<div class="T" style="margin:60px 20px 0;text-align:center"><div style="font:28px/2 Ar">${AR}</div><div style="font:17px/2.3 Ur;margin-top:14px">${UR}</div></div>`+nav('#333')],
 text_page_night:['#121212',st('#fff')+bar('#fff','Duas')+`<div class="T" style="margin:90px 20px 0;text-align:center;color:#eee"><div style="font:28px/2 Ar">${AR}</div><div style="font:17px/2.3 Ur;margin-top:14px">${UR}</div></div>`+nav('#ccc')],
 green_toolbar:['#fff',st('#fff','#075e54')+`<div style="background:#075e54">${bar('#fff','Dua App')}</div>`+`<div class="T" style="margin:40px 20px 0;text-align:center"><div style="font:28px/2 Ar">${AR}</div><div style="font:17px/2.3 Ur;margin-top:14px">${UR}</div></div>`+nav('#333')],
 story_full:['#0b3d3a',`<div style="position:absolute;inset:0">${pic(P,800)}</div><div style="position:relative">${st('#fff')}</div>`],
 plain_full:['#7a2948',st('#fff')+`<div class="T" style="margin:200px 24px 0;text-align:center;color:#fff"><div style="font:28px/2 Ar">${AR}</div><div style="font:17px/2.3 Ur;margin-top:14px">${UR}</div></div>`+nav('#ddd')],
 framed_pic:['#fff',st('#111')+bar('#111','Posts')+head('#111')+pic('background:#fff;border:14px solid #b8892b;color:#222',400)+act('#111')+nav('#333')],
};
(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:360,height:800},deviceScaleFactor:3})).newPage();const T={};let i=0;
for(const k in S){await p.goto('http://localhost:8123/index.html?x',{waitUntil:'commit'});await p.setContent(`<base href="http://localhost:8123/"><style>@font-face{font-family:Ar;src:url(http://localhost:8123/fonts/arabic.ttf)}@font-face{font-family:Ur;src:url(http://localhost:8123/fonts/urdu.woff2)}body{margin:0;height:800px;position:relative;overflow:hidden;background:${S[k][0]}}</style>${S[k][1].replace(/\/p.jpg/g,'http://localhost:8123/photos/none')}`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
const n=`${String(++i).padStart(8,'0')}-0000-0000-0000-000000000000s.jpg`;await p.screenshot({path:'shots/'+n,type:'jpeg',quality:85});T[n]={k,t:await p.evaluate(()=>[...document.querySelectorAll('.T')].map(e=>{const r=e.getBoundingClientRect();return[r.x/360,r.y/800,r.width/360,r.height/800]}))};}
// a normal photo and a long picture that are not screenshots
require('child_process').execSync('ffmpeg -loglevel error -y -i p.jpg -vf crop=600:900 shots/00000090-0000-0000-0000-000000000000.jpg');T['00000090-0000-0000-0000-000000000000.jpg']={k:'portrait_photo',t:null};
fs.writeFileSync('shots/truth.json',JSON.stringify(T));await b.close()})();
