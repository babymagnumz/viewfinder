'use strict';{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const HALF=17.307; // half the long side of a 4:3 frame on a 43.27 mm diagonal: tan(half angle)=HALF/equivalent focal length
const PH={T:{n:'4x',eq:100},W:{n:'1x',eq:24},U:{n:'0.5x',eq:13}},ORDER=['T','W','U'];
const ASP=[['Full sensor',0],['2.76',2.76],['2.39',2.39],['2.00',2],['1.85',1.85],['16:9',16/9],['1.66',1.66],['4:3',4/3],['1:1',1],['4:5',.8],['9:16',9/16]];
const COL={Sage:'#8fb38a',White:'#ffffff',Black:'#111111',Red:'#e2483d'};
const D={cam:'ARRI|ALEXA 35',mode:0,set:'ARRI|Signature Prime',f:35,sq:0,asp:2.39,asp2:0,shade:.7,col:'Sage',cross:true,thirds:false,dark:false,cams:[],sets:[],tan:{},roles:{},scene:'1',shot:1,cust:0};
let S=D;try{S={...D,...JSON.parse(localStorage.vf||'{}')}}catch{}
const save=()=>{try{localStorage.vf=JSON.stringify(S)}catch{}};
const id=x=>x.b+'|'+x.n;
const cams=()=>[...CAMS,...S.cams],sets=()=>[...SETS,...S.sets];
const cam=()=>cams().find(c=>id(c)===S.cam)||CAMS[0],mode=()=>cam().m[S.mode]||cam().m[0],set=()=>sets().find(c=>id(c)===S.set)||SETS[13];
const sq=()=>S.sq||set().s,tanOf=r=>S.tan[r]||HALF/PH[r].eq;
const fmt=n=>String(+(+n).toFixed(1));

// ---- geometry: everything is in half-angle tangents, so it works for any sensor, lens or phone camera
function geo(f=S.f,a=S.asp){const m=mode(),gw=m[1]*sq()/(2*f),gh=m[2]/(2*f);let w=gw,h=gh;if(a){if(a>gw/gh)h=gw/a;else w=gh*a}return{gw,gh,w,h}}
function second(g){const a=S.asp2;if(!a)return null;return a>g.gw/g.gh?{w:g.gw,h:g.gw/a}:{w:g.gh*a,h:g.gh}}
const view=(tan,w,h)=>{const l=Math.max(w,h)||1;return{x:tan*w/l,y:tan*h/l}};
const covers=(v,g)=>v.x*1.005>=g.w&&v.y*1.005>=g.h;

// ---- picture source
const scene=`<svg xmlns="http://www.w3.org/2000/svg" width="2662" height="1498" viewBox="0 0 2662 1498"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#b9cfcf"/><stop offset="1" stop-color="#f6e6cb"/></linearGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#b9b27f"/><stop offset="1" stop-color="#7d8354"/></linearGradient></defs><rect width="2662" height="1498" fill="url(#s)"/><circle cx="1830" cy="430" r="62" fill="#fff6df"/><path d="M0 700Q300 540 620 650T1250 610T1900 640T2662 560V900H0Z" fill="#a9bbaa"/><path d="M0 740Q420 640 800 715T1600 690T2662 700V900H0Z" fill="#86a084"/><rect y="745" width="2662" height="753" fill="url(#g)"/><path d="M1290 748H1340L1720 1498H700Z" fill="#d8c7a0"/><path d="M1340 748L1720 1498H1560L1326 748Z" fill="#c2ae84"/><g><path d="M1545 640L1665 575L1800 640V775H1545Z" fill="#efe3cd"/><path d="M1665 575L1800 640V775H1690V640Z" fill="#cdbd9f"/><path d="M1530 645L1665 565L1815 645L1690 640Z" fill="#8c4f3a"/><rect x="1590" y="690" width="40" height="85" fill="#5a4a3b"/><rect x="1722" y="680" width="42" height="38" fill="#7d8d8c"/></g><g fill="#4f6a4d"><ellipse cx="980" cy="610" rx="95" ry="120"/><ellipse cx="2120" cy="560" rx="150" ry="180"/><ellipse cx="430" cy="540" rx="190" ry="220"/></g><g fill="#6d8a68"><ellipse cx="1000" cy="590" rx="62" ry="86"/><ellipse cx="2160" cy="530" rx="100" ry="130"/><ellipse cx="480" cy="500" rx="125" ry="155"/></g><path d="M970 700h20v90h-20zM2105 710h30v120h-30zM412 730h36v150h-36z" fill="#5b4937"/><ellipse cx="1300" cy="1106" rx="120" ry="13" fill="#8f8259"/><path d="M1292 895H1370L1366 1100H1340L1332 935L1322 1100H1296Z" fill="#3d4a55"/><path d="M1283 765Q1331 735 1379 765L1390 915H1272Z" fill="#a5533b"/><path d="M1345 750Q1366 754 1379 765L1390 915H1345Z" fill="#87402d"/><path d="M1284 768L1262 905L1276 910L1298 800ZM1378 768L1400 905L1386 910L1364 800Z" fill="#a5533b"/><path d="M1318 725h26v28h-26z" fill="#c78f6b"/><ellipse cx="1331" cy="706" rx="25" ry="31" fill="#d9a27d"/><path d="M1304 706Q1300 670 1331 670T1358 706Q1350 688 1331 688T1304 706Z" fill="#3a2a20"/></svg>`;
const vid=$('vid'),pic=$('pic');
let src={k:'demo',el:pic,w:2662,h:1498};pic.src='data:image/svg+xml,'+encodeURIComponent(scene);
let role=null,want=null,stream=null,busy=false,devs={},allDev=[],cmp=false,cal=null,full=false;
const srcTan=()=>src.k==='demo'?1.331:src.k==='photo'?tanOf('W'):tanOf(role||'W');

// Rear cameras only. A camera is used only if it is known to face away; anything front-facing or unknown is dropped.
const LAB=[[/ultra.?wide/i,'U'],[/dual|triple/i,''],[/tele/i,'T'],[/desk/i,'']],FRONT=/front|facetime|selfie|user|true.?depth/i,REAR=/back|rear|environment|ultra.?wide|tele|dual|triple/i;
const facing=x=>[].concat(x?.facingMode||[]);
function isRear(d){if(FRONT.test(d.label))return false;let f=[];try{f=facing(d.getCapabilities?.())}catch{}return f.includes('user')?false:f.includes('environment')||REAR.test(d.label)}
function trackOK(t){let f=[];try{f=[...facing(t.getSettings()),...facing(t.getCapabilities?.())]}catch{}return!FRONT.test(t.label)&&!f.includes('user')&&(f.includes('environment')||REAR.test(t.label))}
function classify(){devs={};
 for(const d of allDev){let r=S.roles[d.label];if(r===undefined){const m=LAB.find(([x])=>x.test(d.label));r=m?m[1]:'W'}if(r&&!devs[r])devs[r]=d.deviceId}}
async function open(devId){stream?.getTracks().forEach(t=>t.stop());stream=null;
 const got=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(devId?{deviceId:{exact:devId}}:{}),facingMode:{exact:'environment'},width:{ideal:3840},height:{ideal:2160}}});
 if(!trackOK(got.getVideoTracks()[0])){got.getTracks().forEach(t=>t.stop());throw new DOMException('Not a rear camera','NotFoundError')}
 stream=got;
 vid.srcObject=stream;await vid.play().catch(()=>{});if(!vid.videoWidth)await new Promise(r=>{vid.addEventListener('loadedmetadata',r,{once:true});setTimeout(r,3000)});
 const t=stream.getVideoTracks()[0];t.onended=()=>{if(stream?.getVideoTracks()[0]===t){stopCam();toast('The camera stopped. Tap Start camera to resume.')}};return t}
function why(e){return /NotFound|Overconstrained/.test(e.name)?'No rear camera was found. The front camera is never used.':e.name==='NotReadableError'?'Another app is using the camera. Close it and try again.':'The camera isn’t available here. Allow camera access for this page, then try again.'}
async function startCam(){if(busy)return;if(!navigator.mediaDevices?.getUserMedia)return toast(why({}),9000);busy=true;$('camGo').disabled=true;$('camGo').textContent='Starting…';
 try{const t=await open();allDev=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&isRear(d));classify();
  const cur=t.getSettings().deviceId;role=ORDER.find(r=>devs[r]&&devs[r]===cur)||null;if(!ORDER.some(r=>devs[r])){devs.W=cur;role='W'}
  src={k:'cam',el:vid,get w(){return vid.videoWidth},get h(){return vid.videoHeight}};vid.hidden=false;pic.hidden=true;$('start').hidden=true;
  navigator.wakeLock?.request('screen').catch(()=>{})}catch(e){stopCam();toast(why(e),9000)}
 busy=false;$('camGo').disabled=false;$('camGo').textContent='Start camera';draw()}
function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null;role=want=null;vid.srcObject=null;if(src.k==='cam'){src={k:'demo',el:pic,w:2662,h:1498};pic.src='data:image/svg+xml,'+encodeURIComponent(scene);$('srcN').textContent='Sample scene, not your camera'}vid.hidden=true;pic.hidden=false;$('start').hidden=false;draw()}
function pick(){if(cal)return cal.r;const g=cmp&&set().f?geo(Math.min(...set().f)):geo(),av=ORDER.filter(r=>devs[r]);return av.find(r=>covers(view(tanOf(r),src.w,src.h),{w:g.w*1.02,h:g.h*1.02}))||av.at(-1)}
async function sync(){if(src.k!=='cam'||busy)return;want=pick();if(!want||want===role)return;busy=true;
 while(src.k==='cam'&&(want=pick())&&want!==role){const r=want,old=role;vid.style.opacity=.25;try{await open(devs[r]);role=r}catch(e){delete devs[r];toast(`Safari wouldn’t open the ${PH[r].n} lens. Using the others.`,6000);if(old&&devs[old])role=null;if(!ORDER.some(x=>devs[x])){busy=false;stopCam();return}}}
 vid.style.opacity=1;busy=false;draw()}
let st;const syncSoon=()=>{clearTimeout(st);st=setTimeout(sync,180)};
vid.addEventListener('resize',()=>draw());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&src.k==='cam'){if(stream?.getVideoTracks()[0]?.readyState!=='live')stopCam();else vid.play().catch(()=>{})}});

// ---- drawing
const stage=$('stage'),ov=$('ov');let last={};
function draw(){const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;
 const g=geo(),v=view(srcTan(),src.w,src.h),cx=W/2,cy=H/2,m=mode();let k;
 if(cal)k=Math.min(W/2/v.x,H/2/v.y);else if(cmp&&set().f){const q=geo(Math.min(...set().f));k=Math.min(W*.47/Math.min(q.w,v.x*1.05),H*.47/Math.min(q.h,v.y*1.05))}else k=full?Math.min((W/2-1)/g.w,(H/2-1)/g.h):Math.min(W*.47/g.w,H*.46/g.h);
 last={k,v,cx,cy};const e=src.el.style;e.width=2*v.x*k+'px';e.height=2*v.y*k+'px';e.left=cx-v.x*k+'px';e.top=cy-v.y*k+'px';
 stage.classList.toggle('dark',S.dark);const col=COL[S.col],R=(q,x='')=>`<rect x="${cx-q.w*k}" y="${cy-q.h*k}" width="${2*q.w*k}" height="${2*q.h*k}" fill="none" ${x}/>`;let o='';
 if(!cal){if(cmp&&set().f){let py=-99;for(const f of set().f){const q=geo(f),on=f===S.f,x=cx-q.w*k,y=cy-q.h*k;if(q.w*k<9)break;o+=R(q,`stroke="${on?'#e2483d':col}" stroke-width="${on?3:1.5}"`);if(y-py>16&&q.w*k>18){o+=`<text x="${Math.max(6,x+6)}" y="${Math.max(16,y+15)}">${fmt(f)}</text>`;py=y}
    o+=`<rect class="hit" data-f="${f}" x="${x}" y="${y}" width="${2*q.w*k}" height="${2*q.h*k}" fill="transparent"/>`}}
  else{o+=`<path fill="${S.dark?'#1d201c':'#faf6ee'}" fill-opacity="${S.shade}" fill-rule="evenodd" d="M0 0H${W}V${H}H0ZM${cx-g.w*k} ${cy-g.h*k}h${2*g.w*k}v${2*g.h*k}h${-2*g.w*k}Z"/>`;
   if(S.asp)o+=R({w:g.gw,h:g.gh},`stroke="${col}" stroke-opacity=".7" stroke-dasharray="2 5"`);o+=R(g,`stroke="${col}" stroke-width="2"`);
   const b=second(g);if(b)o+=R(b,`stroke="${col}" stroke-width="2" stroke-dasharray="10 6"`);
   if(S.thirds)for(const t of[-1/3,1/3])o+=`<path stroke="${col}" stroke-opacity=".7" d="M${cx+g.w*k*t} ${cy-g.h*k}v${2*g.h*k}M${cx-g.w*k} ${cy+g.h*k*t}h${2*g.w*k}"/>`;
   if(S.cross)o+=`<path stroke="${col}" stroke-width="1.5" d="M${cx-9} ${cy}h18M${cx} ${cy-9}v18"/>`}}
 ov.innerHTML=o;
 const n=[];if(!cal){if(!cmp&&src.k==='demo'||src.k!=='demo'||cmp){const vv=src.k==='cam'?view(tanOf(devs.U?'U':devs.W?'W':'T'),src.w,src.h):v;
   if(!cmp&&!covers(vv,g)){const pc=Math.round(100*Math.min(vv.x/g.w,vv.y/g.h,1)),tip=src.k==='cam'&&covers({x:vv.y,y:vv.x},g)?' Turn the phone to fit it.':'';n.push(tip?'Wider than this view.'+tip:`Wider than the phone can show (${pc}% of the frame)`)}}
  const d=Math.hypot(m[1],m[2]);if(set().c&&d>set().c)n.push('This lens set may not cover the sensor')}
 const html=n.map(x=>`<span>${x}</span>`).join('');if($('msg').innerHTML!==html)$('msg').innerHTML=html;
 $('camB').children[0].textContent=cam().b==='Custom'?cam().n:cam().b+' '+cam().n;$('camB').children[1].textContent=m[0]+(m[3]?' (approx.)':'');
 $('setB').children[0].textContent=set().n;$('setB').children[1].textContent=set().b+', '+(sq()===1?'spherical':fmt2(sq())+'x anamorphic');
 $('info').children[0].textContent=$('fsF').textContent=fmt(S.f)+' mm';
 const deg=x=>Math.round(Math.atan(x)*360/Math.PI*10)/10+'°';
 $('info').children[1].innerHTML=`${deg(g.w)} wide, ${deg(g.h)} tall<b style="font-weight:400">${src.k==='cam'?`, phone ${PH[role]?.n||'lens unknown'}`:''}</b>`;
 $('cmpB').setAttribute('aria-pressed',cmp);$('cmpB').hidden=false;syncSoon();if(cal)edges()}
const fmt2=n=>String(+(+n).toFixed(2));
function dial(){const s=set();if(!s.f){$('dial').innerHTML=`<input type="range" id="fr" min="8" max="300" step="1" value="${S.f}" aria-label="Focal length in mm">`;$('fr').oninput=e=>{S.f=+e.target.value;save();draw()};return}
 if(!s.f.includes(S.f))S.f=s.f.reduce((a,b)=>Math.abs(b-S.f)<Math.abs(a-S.f)?b:a);
 $('dial').innerHTML=s.f.map(f=>`<button data-f="${f}" aria-pressed="${f===S.f}">${fmt(f)}</button>`).join('');centre()}
function centre(){const b=$('dial').querySelector('[aria-pressed=true]'),d=$('dial');if(b)d.scrollTo({left:b.offsetLeft-d.offsetLeft-d.clientWidth/2+b.offsetWidth/2,top:b.offsetTop-d.offsetTop-d.clientHeight/2+b.offsetHeight/2})}
function setF(f){S.f=f;save();for(const b of $('dial').querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.f===f);centre();draw()}
function step(n){const l=set().f;if(!l){S.f=Math.min(300,Math.max(8,S.f+n));return all()}const i=l.indexOf(S.f)+n;if(l[i])setF(l[i])}
function all(){dial();draw();save()}

$('dial').onclick=e=>{const b=e.target.closest('[data-f]');if(b)setF(+b.dataset.f)};
let sx=null;stage.addEventListener('pointerdown',e=>{sx=cal||e.target.closest('button')?null:e.clientX});
stage.addEventListener('pointerup',e=>{if(sx===null)return;const d=e.clientX-sx;sx=null;if(Math.abs(d)>40)return step(d<0?1:-1);if(full&&!cmp)return $('app').classList.toggle('clean');if(cmp){const hits=[...ov.querySelectorAll('.hit')].filter(r=>{const b=r.getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom});if(hits.length){cmp=false;setF(+hits.at(-1).dataset.f)}}});
stage.addEventListener('pointercancel',()=>sx=null);
addEventListener('keydown',e=>{if($('dlg').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});
$('camGo').onclick=startCam;$('picGo').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{stopCam();src={k:'photo',el:pic,w:i.naturalWidth,h:i.naturalHeight};pic.src=u;$('srcN').textContent='Your photo, treated as taken on the 1x lens';draw()};i.onerror=()=>toast('That photo couldn’t be opened.');i.src=u};
$('cmpB').onclick=()=>{if(!set().f)return toast('Choose a lens set with fixed focal lengths to compare.');cmp=!cmp;draw()};

// ---- full screen: fills the page everywhere, and hides the browser's bars where the browser allows it
let hinted=false;
function setFull(on){if(full===on)return;full=on;$('app').classList.toggle('full',on);$('app').classList.remove('clean');
 if(on){try{document.documentElement.requestFullscreen?.()?.catch(()=>{})}catch{}if(!hinted){hinted=true;toast(innerHeight>innerWidth?'Turn the phone sideways for a bigger frame. Tap the picture to hide the controls.':'Tap the picture to hide the controls.',4000)}}
 else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 draw();if(!on)centre()}
$('fsB').onclick=()=>setFull(true);$('fsX').onclick=()=>setFull(false);$('fsL').onclick=()=>step(-1);$('fsR').onclick=()=>step(1);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)setFull(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&full&&!dlg.open)setFull(false)});

// ---- toast and sheets
let tt;function toast(t,ms=3500,act,fn){const e=$('toast');e.textContent=t;if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{e.hidePopover();fn()};e.append(b)}try{e.hidePopover()}catch{}(dlg.open?dlg:document.body).append(e);e.showPopover();clearTimeout(tt);tt=setTimeout(()=>{try{e.hidePopover()}catch{}},ms)}
const dlg=$('dlg'),body=$('body');let onAct=null,onClose=null;
function sheet(t,html,act,close){$('dT').textContent=t;body.innerHTML=html;body.scrollTop=0;onAct=act;onClose=close||null;if(!dlg.open)dlg.showModal()}
$('dX').onclick=()=>dlg.close();dlg.onclose=()=>{onClose?.();onClose=null;body.innerHTML='';document.body.append($('toast'));draw()};dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
body.onclick=e=>{const b=e.target.closest('[data-a]');if(b)onAct?.(b.dataset.a,b.dataset.v,b)};
const btn=(a,v,t,on,x='')=>`<button data-a="${a}" data-v="${esc(v)}" ${on===undefined?'':`aria-pressed="${on}"`} ${x}>${t}</button>`;
const brands=l=>[...new Set(l.map(x=>x.b))];
const keep=fn=>{const y=body.scrollTop;fn();body.scrollTop=y};

$('camB').onclick=function camSheet(){
 sheet('Camera',`<h3>Sensor mode, ${esc(cam().n)}</h3><div class="list">${cam().m.map((m,i)=>btn('mode',i,`<span>${esc(m[0])}</span><small>${m[3]?'about ':''}${fmt2(m[1])} x ${fmt2(m[2])} mm</small>`,i===S.mode)).join('')}</div>${brands(cams()).map(b=>`<h3>${esc(b)}</h3><div class="opts">${cams().filter(c=>c.b===b).map(c=>btn('cam',id(c),esc(c.n),id(c)===S.cam)).join('')}</div>`).join('')}
 <h3>Add a sensor</h3><label>Name<input id="cn" maxlength="40"></label><div class="two"><label>Width, mm<input id="cw" inputmode="decimal"></label><label>Height, mm<input id="ch" inputmode="decimal"></label></div><p>${btn('add','','Add sensor',undefined,'class="go"')} ${cam().b==='Custom'?btn('del','','Remove '+esc(cam().n)):''}</p><small>“About” marks sizes worked out from pixel counts or not confirmed by a manufacturer document.</small>`,
 (a,v)=>{if(a==='cam'){S.cam=v;S.mode=0}else if(a==='mode')S.mode=+v;else if(a==='del'){S.cams=S.cams.filter(c=>id(c)!==S.cam);S.cam=D.cam;S.mode=0}else{const n=$('cn').value.trim(),w=num('cw'),h=num('ch');if(!n||!(w>2&&w<100&&h>2&&h<100))return toast('Enter a name, and a width and height in mm.');S.cams=S.cams.filter(c=>c.n!==n).concat({b:'Custom',n,m:[['Custom',w,h]]});S.cam='Custom|'+n;S.mode=0}
  all();if(a==='mode')dlg.close();else camSheet()})};
const num=i=>parseFloat($(i).value.replace(',','.'));
$('setB').onclick=function setSheet(){const ana=S.kind==='a';const pool=sets().filter(s=>s.b==='Other'||s.b==='Custom'||(s.s>1)===ana);
 sheet('Lenses',`<h3>Type</h3><div class="opts">${btn('kind','s','Spherical',!ana)}${btn('kind','a','Anamorphic',ana)}</div>${brands(pool).map(b=>`<h3>${esc(b)}</h3><div class="list">${pool.filter(c=>c.b===b).map(c=>btn('set',id(c),`<span>${esc(c.n)}${c.s>1?` <small>${fmt2(c.s)}x</small>`:''}</span><small>${c.f?fmt(c.f[0])+' to '+fmt(c.f.at(-1))+' mm'+(c.u?', check list':''):'Slider'}</small>`,id(c)===S.set)).join('')}</div>`).join('')}
 <h3>Squeeze</h3><div class="opts">${[0,1,1.25,1.3,1.33,1.5,1.6,1.8,2].map(q=>btn('sq',q,q?q+'x':'From lens set',S.sq===q)).join('')}</div>
 <h3>Add your own set</h3><label>Name<input id="ln" maxlength="40"></label><label>Focal lengths, separated by commas<input id="lf" placeholder="18, 25, 32, 50, 75" inputmode="text"></label><label>Squeeze<input id="ls" inputmode="decimal" value="1"></label><p>${btn('add','','Add lens set',undefined,'class="go"')} ${set().b==='Custom'?btn('del','','Remove '+esc(set().n)):''}</p><small>“Check list” marks sets whose focal lengths I couldn’t fully confirm.</small>`,
 (a,v)=>{if(a==='kind'){S.kind=v;save();return setSheet()}if(a==='sq'){S.sq=+v;all();return keep(setSheet)}if(a==='set'){S.set=v;S.sq=0;all();return dlg.close()}
  if(a==='del'){S.sets=S.sets.filter(c=>id(c)!==S.set);S.set=D.set;all();return setSheet()}
  const n=$('ln').value.trim(),f=[...new Set($('lf').value.split(/[,;\s]+/).map(Number).filter(x=>x>=4&&x<=2000))].sort((x,y)=>x-y),q=num('ls');if(!n||!f.length||!(q>=1&&q<=2.5))return toast('Enter a name, at least one focal length, and a squeeze from 1 to 2.5.');
  S.sets=S.sets.filter(c=>c.n!==n).concat({b:'Custom',n,s:q,f});S.set='Custom|'+n;S.sq=0;all();dlg.close()})};
$('frmB').onclick=function frame(){const o=ASP.slice();
 sheet('Frame lines',`<h3>Frame</h3><div class="opts">${o.map(([n,a])=>btn('asp',a,n,Math.abs(S.asp-a)<.001)).join('')}</div><label>Custom ratio, such as 2.2<input id="ar" inputmode="decimal" value="${o.some(x=>Math.abs(x[1]-S.asp)<.001)?'':S.asp}"></label><p>${btn('car','','Use custom ratio')}</p>
 <h3>Second frame</h3><div class="opts">${o.map(([n,a])=>btn('asp2',a,a?n:'None',Math.abs(S.asp2-a)<.001)).join('')}</div>
 <h3>Shading outside the frame</h3><input type="range" id="sh" min="0" max="1" step=".05" value="${S.shade}" aria-label="Shading"><h3>Line colour</h3><div class="opts">${Object.keys(COL).map(c=>btn('col',c,c,S.col===c)).join('')}</div>
 <h3>Guides</h3>${[['cross','Centre cross'],['thirds','Thirds'],['dark','Dark surround for night work']].map(([k,n])=>`<label class="ck"><input type="checkbox" data-a="ck" data-v="${k}" ${S[k]?'checked':''}>${n}</label>`).join('')}`,
 (a,v,b)=>{if(a==='ck'){S[v]=b.checked;save();return draw()}if(a==='car'){const r=num('ar');if(!(r>.3&&r<5))return toast('Enter a ratio between 0.3 and 5.');S.asp=r}else S[a]=a==='col'?v:+v;save();draw();keep(frame)});
 $('sh').oninput=e=>{S.shade=+e.target.value;save();draw()}};

// ---- setup, lens test, calibration
let testTxt='';const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
$('optB').onclick=function opt(){
 sheet('Setup',`${installed?'':'<h3>Remove the browser bars</h3><p>In Safari, open the Share menu and choose Add to Home Screen. Then open Viewfinder from its icon.</p>'}<h3>Phone lenses</h3><p>Defaults suit an iPhone 17 Pro. Calibrate each lens once for the best match.</p><div class="list">${['U','W','T'].map(r=>btn('cal',r,`<span>Calibrate ${PH[r].n}</span><small>${fmt(HALF/tanOf(r))} mm equivalent${S.tan[r]?', calibrated':''}</small>`)).join('')}</div>
 <div class="two">${btn('test','','Test all lenses')}${btn('reset','','Reset calibration')}</div>${testTxt?`<pre>${esc(testTxt)}</pre><p>${btn('copy','','Copy results')}</p>`:''}
 ${allDev.length?`<h3>Which camera is which</h3>${allDev.map((d,i)=>{const cur=ORDER.find(r=>devs[r]===d.deviceId)||'';return`<label>${esc(d.label||'Camera '+(i+1))}<select id="role${i}" data-i="${i}">${[['','Not used'],['U','0.5x'],['W','1x'],['T','4x']].map(([v,n])=>`<option value="${v}" ${v===cur?'selected':''}>${n}</option>`).join('')}</select></label>`}).join('')}`:''}
 ${src.k==='cam'?`<h3>Camera</h3><p>${btn('stop','','Stop camera')}</p>`:src.k==='photo'?`<h3>Picture</h3><p>${btn('demo','','Back to sample scene')}</p>`:''}
 <h3>Backup</h3><p>Shots are kept only on this phone. Save a backup after each day.</p><div class="opts">${btn('bak','','Save backup')}${btn('rest','','Restore backup')}</div>`,
 async(a,v,b)=>{if(a==='cal'){if(src.k!=='cam')return toast('Start the camera first, then calibrate.');if(!devs[v])return toast(`Safari hasn’t given us the ${PH[v].n} lens.`);dlg.close();return startCal(v)}
  if(a==='reset'){S.tan={};save();toast('Calibration reset');return opt()}if(a==='stop'){stopCam();return dlg.close()}if(a==='demo'){src.k='cam';stopCam();return dlg.close()}
  if(a==='copy')return navigator.clipboard.writeText(testTxt).then(()=>toast('Copied'),()=>toast('Select the text to copy it.'));
  if(a==='bak')return backup();if(a==='rest')return $('bfile').click();
  if(a==='test'){if(src.k!=='cam')return toast('Start the camera first, then test.');if(busy)return;busy=true;b.textContent='Testing…';b.disabled=true;const out=[];
   for(const d of allDev){try{const t=await open(d.deviceId),s=t.getSettings(),c=t.getCapabilities?.()||{};out.push(`${d.label||'Unnamed'}: ${vid.videoWidth}x${vid.videoHeight}, ${Math.round(s.frameRate||0)} fps, zoom ${c.zoom?c.zoom.min+' to '+c.zoom.max:'not offered'}, used as ${PH[ORDER.find(r=>devs[r]===d.deviceId)]?.n||'nothing'}`)}catch(e){out.push(`${d.label||'Unnamed'}: failed, ${e.name}`)}}
   testTxt=out.join('\n');role=null;busy=false;await sync();if(dlg.open)opt()}});
 body.querySelectorAll('select[data-i]').forEach(s=>s.onchange=()=>{const l=allDev[+s.dataset.i].label;if(s.value)for(const d of allDev)if(d.label!==l&&devs[s.value]===d.deviceId)S.roles[d.label]='';S.roles[l]=s.value;save();classify();role=null;draw();opt()})};
function startCal(r){setFull(false);cal={r,a:.35,b:.65};cmp=false;for(const i of['info','dial','bar','shut'])$(i).hidden=true;$('top').style.visibility='hidden';const c=$('cal');c.hidden=false;
 c.innerHTML=`<p><b>Calibrate ${PH[r].n}.</b> Face a flat object of known width square-on, such as a door. Drag the two lines to its edges.</p><label>Object width, cm<input id="qw" inputmode="decimal"></label><label>Phone to object, cm<input id="qd" inputmode="decimal"></label><button id="qx">Cancel</button><button class="go" id="qs">Save</button>`;
 for(const n of['a','b']){const d=document.createElement('div');d.className='edge';d.id='edge'+n;d.onpointerdown=e=>d.setPointerCapture(e.pointerId);d.onpointermove=e=>{if(d.hasPointerCapture(e.pointerId)){const q=stage.getBoundingClientRect();cal[n]=Math.min(1,Math.max(0,(e.clientX-q.left)/q.width));edges()}};stage.append(d)}
 $('qx').onclick=endCal;$('qs').onclick=()=>{const w=num('qw'),d=num('qd'),p=Math.abs(cal.b-cal.a)*stage.clientWidth;if(role!==r||busy)return toast('Wait for the lens to switch.');if(!(w>0&&d>0&&p>20))return toast('Enter both measurements and place the lines.');
  const t=calTan(Math.max(last.v.x,last.v.y)*last.k,w,d,p),ratio=t/(HALF/PH[r].eq);if(ratio<.75||ratio>1.33)return toast('That’s far from what this lens should give. Check the measurements and lines.',6000);S.tan[r]=t;save();toast(`${PH[r].n} calibrated: ${fmt(HALF/t)} mm equivalent`);endCal()};draw()}
const calTan=(halfLongPx,w,d,p)=>halfLongPx*(w/d)/p;
function edges(){for(const n of['a','b']){const e=$('edge'+n);if(e)e.style.left=cal[n]*100+'%'}}
function endCal(){cal=null;document.querySelectorAll('.edge').forEach(e=>e.remove());$('cal').hidden=true;$('top').style.visibility='';for(const i of['info','dial','bar','shut'])$(i).hidden=false;draw()}

// ---- shots
let db=null,mem=[];const dbp=new Promise(r=>{try{const q=indexedDB.open('viewfinder',1);q.onupgradeneeded=()=>q.result.createObjectStore('shots',{keyPath:'id'});q.onsuccess=()=>r(db=q.result);q.onerror=()=>r(null)}catch{r(null)}});
const tx=(m,fn)=>new Promise((ok,no)=>{const t=db.transaction('shots',m),q=fn(t.objectStore('shots'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)});
async function put(s){await dbp;if(db)try{return await tx('readwrite',o=>o.put(s))}catch{}mem=mem.filter(x=>x.id!==s.id).concat(s);toast('This browser won’t store shots. Save a backup before you close the page.',7000)}
async function shots(){await dbp;let l=[];if(db)try{l=await tx('readonly',o=>o.getAll())}catch{}return[...l,...mem].sort((a,b)=>a.id-b.id)}
async function drop(i){await dbp;mem=mem.filter(x=>x.id!==i);if(db)await tx('readwrite',o=>o.delete(i))}
const jpg=(c,q=.9)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
function grab(){const g=geo(),v=view(srcTan(),src.w,src.h),ppt=Math.max(src.w,src.h)/2/srcTan();let w=Math.min(2400,Math.max(1280,2*g.w*ppt)),h=w*g.h/g.w;if(h>2400){w*=2400/h;h=2400}const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);const k=c.width/(2*g.w),x=c.getContext('2d');x.fillStyle='#efe8da';x.fillRect(0,0,c.width,c.height);x.drawImage(src.el,c.width/2-v.x*k,c.height/2-v.y*k,2*v.x*k,2*v.y*k);return c}
const line1=s=>`Scene ${s.scene||'-'}, shot ${s.shot||'-'}`,line2=s=>`${s.cam}, ${s.mode}`,line3=s=>`${s.set} ${fmt(s.f)} mm${s.sq>1?`, ${fmt2(s.sq)}x`:''}, ${s.asp}`;
const aspN=a=>ASP.find(x=>Math.abs(x[1]-a)<.001)?.[0]||String(a);
$('shut').onclick=async()=>{if(busy)return toast('Switching phone lens. Try again in a moment.');if(src.k==='cam'&&!vid.videoWidth)return;if(cmp){cmp=false;draw()}
 try{const b=await jpg(grab());const s={id:Date.now(),scene:S.scene,shot:String(S.shot),notes:'',cam:$('camB').children[0].textContent,mode:mode()[0],set:set().n,f:S.f,sq:sq(),asp:aspN(S.asp),img:b};await put(s);S.shot=(parseInt(S.shot)||0)+1;save();count();toast(`${line1(s)} saved`,4500,'Edit',()=>{setFull(false);edit(s.id)})}catch{toast('The still couldn’t be saved.')}};
async function count(){const n=(await shots()).length;$('shotB').textContent=n?`Shots ${n}`:'Shots'}
let urls=[];const url=b=>{const u=URL.createObjectURL(b);urls.push(u);return u},free=()=>{urls.forEach(URL.revokeObjectURL);urls=[]};
$('shotB').onclick=list;
async function list(){const l=await shots();free();sheet('Shots',(l.length?`<p class="opts">${btn('pdf','','Export PDF',undefined,'class="go"')}${btn('bak','','Save backup')}</p><div class="shots">${l.slice().reverse().map(s=>btn('ed',s.id,`<img alt="" src="${url(s.img)}"><div><b>${esc(line1(s))}</b><br><small>${esc(line3(s))}</small>${s.notes?'<br>'+esc(s.notes):''}</div>`)).join('')}</div>`:'<h3>No shots yet</h3><p>Line up a frame and press the round green button. Each still keeps its camera, lens and frame.</p>')+`<h3>Next still</h3><div class="two"><label>Scene<input id="ns" maxlength="12" value="${esc(S.scene)}"></label><label>Shot number<input id="nn" inputmode="numeric" value="${esc(S.shot)}"></label></div>`,
 (a,v)=>{if(a==='ed')edit(+v);if(a==='pdf')pdf();if(a==='bak')backup()},free);
 $('ns').oninput=e=>{if(e.target.value!==S.scene){S.scene=e.target.value;S.shot=1;$('nn').value=1}save()};$('nn').oninput=e=>{S.shot=parseInt(e.target.value)||1;save()}}
async function edit(i){const s=(await shots()).find(x=>x.id===i);if(!s)return;free();
 sheet(line1(s),`<img alt="Saved still" src="${url(s.img)}"><p>${esc(line2(s))}<br>${esc(line3(s))}<br><small>${esc(new Date(s.id).toLocaleString())}</small></p><div class="two"><label>Scene<input id="es" maxlength="12" value="${esc(s.scene)}"></label><label>Shot<input id="eh" maxlength="12" value="${esc(s.shot)}"></label></div><label>Notes<textarea id="en" rows="3">${esc(s.notes)}</textarea></label><p class="opts">${btn('back','','All shots')}${btn('img','','Save image',undefined,'class="go"')}${btn('use','','Use this setup')}${btn('del','','Delete')}</p>`,
 async a=>{if(a==='back')return list();if(a==='img')return out(`scene-${safe(s.scene)}-shot-${safe(s.shot)}.jpg`,await stamp(s));
  if(a==='use'){const c=cams().find(c=>(c.b==='Custom'?c.n:c.b+' '+c.n)===s.cam),l=sets().find(x=>x.n===s.set);if(!c||!l)return toast('That camera or lens set is no longer in your list.');S.cam=id(c);S.mode=Math.max(0,c.m.findIndex(m=>m[0]===s.mode));S.set=id(l);S.sq=l.s===s.sq?0:s.sq;S.f=s.f;S.asp=ASP.find(x=>x[0]===s.asp)?.[1]??(+s.asp||0);all();return dlg.close()}
  if(a==='del'){await drop(s.id);count();await list();toast('Shot deleted',6000,'Undo',async()=>{await put(s);count();if(dlg.open)list()})}},free);
 for(const[k,f]of[['es','scene'],['eh','shot'],['en','notes']])$(k).oninput=e=>{s[f]=e.target.value;put(s)}}
const safe=s=>String(s||'x').replace(/[^\w-]+/g,'_');
async function bmp(b){const i=new Image,u=URL.createObjectURL(b);try{await new Promise((ok,no)=>{i.onload=ok;i.onerror=no;i.src=u})}finally{URL.revokeObjectURL(u)}return i}
async function stamp(s){const i=await bmp(s.img),w=i.naturalWidth,h=i.naturalHeight,u=Math.max(w,900)/60,c=document.createElement('canvas');c.width=w;c.height=h+u*(s.notes?6.6:5);const x=c.getContext('2d');x.fillStyle='#faf6ee';x.fillRect(0,0,w,c.height);x.drawImage(i,0,0);x.fillStyle='#2f352d';const t=(q,y,b)=>{x.font=`${b?600:400} ${u*(b?1.35:1.1)}px Figtree,system-ui,sans-serif`;x.fillText(q,u,h+y*u,w-2*u)};t(line1(s),1.9,1);t(line2(s)+', '+line3(s),3.7);if(s.notes)t(s.notes.replace(/\s+/g,' '),5.4);return jpg(c)}
async function out(filename,data){const type=/pdf$/.test(filename)?'application/pdf':/jpg$/.test(filename)?'image/jpeg':'application/json',file=new File([data],filename,{type});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return;if(e.name==='NotAllowedError')return toast('Your file is ready.',30000,'Save',()=>out(filename,data))}}
 const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast('File saved')}
const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
const today=()=>{const d=new Date;return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
async function backup(){const l=await shots();toast('Preparing backup…');out(`viewfinder-backup-${today()}.json`,JSON.stringify({v:1,settings:S,shots:await Promise.all(l.map(async s=>({...s,img:await b64(s.img)})))}))}
$('bfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());if(j.v!==1||!Array.isArray(j.shots))throw 0;let n=0;for(const s of j.shots){if(!Number.isFinite(s.id)||!/^data:image\/jpeg;base64,/.test(s.img))continue;const raw=atob(s.img.split(',')[1]);await put({...s,img:new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'image/jpeg'})});n++}
 const q=j.settings||{};if(Array.isArray(q.cams))S.cams=[...S.cams,...q.cams.filter(c=>c?.b==='Custom'&&Array.isArray(c.m)&&!S.cams.some(x=>x.n===c.n))];if(Array.isArray(q.sets))S.sets=[...S.sets,...q.sets.filter(c=>c?.b==='Custom'&&Array.isArray(c.f)&&!S.sets.some(x=>x.n===c.n))];if(q.tan&&!Object.keys(S.tan).length)S.tan=q.tan;all();count();dlg.close();toast(`${n} shots restored`)}catch{toast('That isn’t a viewfinder backup.')}};
async function pdf(){const l=await shots();toast('Making PDF…',8000);try{
 if(!window.jspdf)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
 const p=new jspdf.jsPDF({unit:'mm',format:'a4'});l.forEach((s,i)=>s.i=i);for(const s of l){const r=s.i%4;if(!r){if(s.i)p.addPage();p.setFillColor(250,246,238);p.rect(0,0,210,297,'F');p.setTextColor(47,53,45);p.setFont('helvetica','bold');p.setFontSize(15);p.text('Shot list',14,17);p.setFont('helvetica','normal');p.setFontSize(9);p.text(today()+', page '+(s.i/4+1),196,17,{align:'right'})}
  const i=await bmp(s.img),y=25+r*66,k=Math.min(104/i.naturalWidth,58/i.naturalHeight);p.addImage(await b64(s.img),'JPEG',14,y,i.naturalWidth*k,i.naturalHeight*k,undefined,'FAST');p.setFont('helvetica','bold');p.setFontSize(12);p.text(line1(s),124,y+5,{maxWidth:72});p.setFont('helvetica','normal');p.setFontSize(9.5);const t=[line2(s),line3(s),...(s.notes?['',s.notes]:[])].flatMap(q=>p.splitTextToSize(q,72));p.text(t.slice(0,11),124,y+12)}
 await out(`shot-list-${today()}.pdf`,p.output('blob'))}catch{toast('The PDF couldn’t be made. Try again.',6000)}}

// The page can be taller than the part of it on screen (browser bars): fit to what is visible.
const root=document.documentElement,fit=h=>{if(h>=200&&h<innerHeight-2)root.style.setProperty('--vh',Math.floor(h)+'px');else root.style.removeProperty('--vh')};
const io=new IntersectionObserver(l=>{const e=l.at(-1);if(/INPUT|TEXTAREA/.test(document.activeElement?.tagName)&&document.activeElement.type!=='range')return;if(e.intersectionRect.top<=1)fit(e.intersectionRect.height)},{threshold:Array.from({length:101},(_,i)=>i/100)});io.observe($('probe'));
addEventListener('resize',()=>{io.unobserve($('probe'));io.observe($('probe'))});
navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{});
const ro=new ResizeObserver(()=>{draw();centre()});ro.observe(stage);
S.kind??=set().s>1?'a':'s';all();count();
if(location.hostname==='localhost')window.vfTest={geo,view,covers,calTan,S,get role(){return role},get src(){return src}};
}
