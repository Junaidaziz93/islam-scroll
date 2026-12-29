// The feed goes on loading while its end stays in sight, also when the first posts are short. Runs against srv.js.
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}});const T=(n,v)=>console.log(v===true?'ok  ':'FAIL',n,v===true?'':JSON.stringify(v));const x=await b.newContext({viewport:{width:393,height:851}}),p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(require('./nat.js'),[]);await p.goto('http://localhost:8123/');await p.waitForSelector('.post');await p.addStyleTag({content:'#feed .post{height:90px!important;overflow:hidden!important}'});
const n=()=>p.evaluate(()=>document.querySelectorAll('#feed .post').length);
const full=await p.waitForFunction(()=>!endNear(),null,{timeout:60000}).then(()=>true,()=>false);T('short posts: loads on by itself until the screen is well filled',full||await n());
const a=await n();await p.waitForTimeout(5000);T('then stops until someone scrolls',(await n())-a<=4||[a,await n()]);
T('no errors',!errs.length||errs);await b.close()})();
