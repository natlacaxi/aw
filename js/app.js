const $=s=>document.querySelector(s);
const D={mode:'classique',dv:10,du:'s',size:220,shape:'rond',theme:'violet',fx:'pulse',op:100,tap:'bip',alarm:'sirene',vol:70,esc:true,escT:3,ramp:6,warn:3,vib:true,vlen:'moyen',notif:true,flash:true,dim:false,keepOn:true,sec:true,h12:false,date:true,aOn:false,aTime:'07:00',aSnd:'sirene',aRep:'once',snz:5,aNext:0,aSnz:0};
const S={...D};
try{const o=JSON.parse(localStorage.getItem('talcoawake')||'{}');if(o.delay!=null&&o.dv==null){o.dv=Math.min(60,Math.max(1,+o.delay||10));o.du='s'}delete o.delay;if(o.aTime&&o.aTime.length>5)o.aTime=o.aTime.slice(0,5);Object.assign(S,o)}catch(e){}
const save=()=>{try{localStorage.setItem('talcoawake',JSON.stringify(S))}catch(e){}};
const VL={court:[20],moyen:[45],long:[110]};
const SCHEMA=[
['aOn','Alarme activée','toggle'],
['aTime','Heure et minute','time'],
['aSnd','Sonnerie de l’alarme','select',[['sirene','Sirène de bombe'],['bip','Bips rapides'],['cloche','Cloche'],['klaxon','Klaxon']]],
['aRep','Répétition','select',[['once','Une seule fois'],['daily','Tous les jours'],['week','Du lundi au vendredi']]],
['snz','Durée du report','range',1,30,1],
['mode','Mode','select',[['classique','Classique'],['mouvant','Mouvant (le bouton bouge)'],['aleatoire','Aléatoire (délai variable)'],['discret','Discret (vibration, presque invisible)'],['zen','Zen (respiration)']]],
['dv','Délai entre deux appuis','dur'],
['size','Taille du bouton','range',80,340,5],
['shape','Forme','select',[['rond','Rond'],['carre','Carré arrondi'],['hexagone','Hexagone'],['etoile','Étoile'],['losange','Losange']]],
['theme','Couleur','select',[['violet','Violet'],['vert','Vert'],['bleu','Bleu'],['rouge','Rouge'],['orange','Orange'],['rose','Rose'],['cyan','Cyan'],['blanc','Blanc'],['arcenciel','Arc-en-ciel']]],
['fx','Effet','select',[['aucun','Aucun'],['pulse','Pulsation'],['glow','Halo'],['ripple','Onde'],['orbit','Orbite'],['flottant','Flottant']]],
['op','Opacité du bouton','range',10,100,5],
['tap','Son d’appui','select',[['bip','Bip'],['clic','Clic'],['pop','Pop'],['cloche','Cloche'],['aucun','Silencieux']]],
['alarm','Sonnerie anti-endormissement','select',[['sirene','Sirène de bombe'],['bip','Bips rapides'],['cloche','Cloche'],['klaxon','Klaxon']]],
['vol','Volume maximum','range',0,100,5],
['esc','Bips puis sirène de bombe','toggle'],
['escT','Sirène après (sans réponse)','range',1,20,1],
['ramp','Montée en volume (crescendo)','range',2,30,1],
['warn','Bips d’avertissement avant la fin','range',1,10,1],
['vib','Vibration','toggle'],
['vlen','Force de la vibration d’appui','select',[['court','Légère'],['moyen','Moyenne'],['long','Forte']]],
['notif','Notification','toggle'],
['flash','Flash rouge pendant l’alerte','toggle'],
['dim','Écran assombri (discrétion)','toggle'],
['keepOn','Garder l’écran allumé','toggle'],
['sec','Afficher les secondes','toggle'],
['h12','Format 12 h (AM/PM)','toggle'],
['date','Afficher la date','toggle']];
const UNIT={size:' px',op:' %',vol:' %',escT:' s',ramp:' s',warn:' s',snz:' min'};
const SEG=new Set(['vlen']);
const GROUPS=[['Alarme',['aOn','aTime','aSnd','aRep','snz']],['Mode',['mode','dv']],['Bouton',['size','shape','theme','fx','op']],['Sons',['tap','alarm','vol','esc','escT','ramp','warn']],['Alertes',['vib','vlen','notif','flash','dim','keepOn']],['Affichage',['sec','h12','date']]];
let st='idle',dl=0,cur=0,taps=0,t0=0,wake=null,vi=null,hi=null,hue=0,lastW=0,lastSec=-1,reason='miss',wasRun=false,warnPlayed=false,previewing=false,testing=false,testT=null,deniedShown=false;
const btn=$('#btn'),wrap=$('#wrap');
const vb=p=>{if(S.vib&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};
const pad=n=>String(n).padStart(2,'0');
const fmt=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?`${h}:${pad(m)}:${pad(r)}`:`${m}:${pad(r)}`};
const delaySec=()=>S.dv*(S.du==='m'?60:1);
const durLabel=ms=>{const s=Math.round(ms/1000);return s<60?s+' s':Math.round(s/60)+' min'};

/* ---------- Heure ---------- */
function hm(d,withSec){let h=d.getHours(),ap='';if(S.h12){ap=h>=12?' PM':' AM';h=h%12||12}return (S.h12?h:pad(h))+':'+pad(d.getMinutes())+(withSec?':'+pad(d.getSeconds()):'')+ap}
const parseT=s=>{const [h,m]=(s||'07:00').split(':').map(Number);return[h||0,m||0,0]};
const alarmLabel=()=>{const [h,m,s]=parseT(S.aTime),d=new Date();d.setHours(h,m,s,0);return hm(d,s>0)};
function rel(ms){const s=Math.max(0,Math.round(ms/1000));if(s<60)return 'dans '+s+' s';const m=Math.floor(s/60);if(m<10)return `dans ${m} min ${pad(s%60)} s`;if(m<60)return 'dans '+m+' min';return `dans ${Math.floor(m/60)} h ${pad(m%60)} min`}
function setTxt(el,t){if(el.textContent!==t)el.textContent=t}
function tickClock(){
 const d=new Date(),h=d.getHours();let hh=h,ap='';if(S.h12){ap=h>=12?'PM':'AM';hh=h%12||12}
 setTxt($('#hm'),(S.h12?hh:pad(hh))+':'+pad(d.getMinutes()));setTxt($('#sc'),':'+pad(d.getSeconds()));setTxt($('#ap'),ap);
 setTxt($('#date'),d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}));
 setTxt($('#al-time'),hm(d,false));
}
function renderChip(){
 let t=0,pre='';if(S.aSnz){t=S.aSnz;pre='Report · '}else if(S.aOn&&S.aNext){t=S.aNext}
 $('#chip').classList.toggle('on',!!t);
 setTxt($('#chip-t'),t?`${pre}${hm(new Date(t),parseT(S.aTime)[2]>0&&!S.aSnz)} · ${rel(t-Date.now())}`:'Régler une alarme');
}

/* ---------- Alarme à heure précise ---------- */
function nextAlarm(from){const [h,m,s]=parseT(S.aTime),d=new Date(from);d.setHours(h,m,s,0);if(d.getTime()<=from)d.setDate(d.getDate()+1);if(S.aRep==='week')while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);return d.getTime()}
function armAlarm(announce){
 S.aSnz=0;S.aNext=S.aOn?nextAlarm(Date.now()):0;save();renderChip();updateLock();
 if(announce&&S.aOn){toast(`Alarme réglée à ${alarmLabel()} · ${rel(S.aNext-Date.now())}`,'ok');askNotif(true);Snd.unlock();setTimeout(volHint,3400)}
}
function advanceAlarm(){
 if(S.aRep==='once'){S.aOn=false;S.aNext=0;const c=$('#f-aOn');if(c)c.checked=false}
 else S.aNext=nextAlarm(Math.max(Date.now(),S.aNext)+1000);
 save();renderChip();updateLock();
}
function checkAlarms(now){
 if(st==='alarm'||previewing)return;
 if(S.aSnz&&now>=S.aSnz){S.aSnz=0;save();alarm('clock');return}
 if(S.aOn&&S.aNext&&now>=S.aNext){
  const late=now-S.aNext;advanceAlarm();
  if(late<=120000)alarm('clock');else toast('Alarme manquée (l’app était en veille)','warn');
 }
}
function snooze(){
 if(st!=='alarm'||reason!=='clock')return;
 S.aSnz=Date.now()+S.snz*60000;save();closeNotif();hideAlert();quiet();
 if(wasRun)start();else stopAll();
 toast(`Alarme reportée de ${S.snz} min`,'ok');renderChip();updateLock();
}

/* ---------- Écran, thème, réglages ---------- */
function apply(){
 const r=document.documentElement.style,[a,b]=THEMES[S.theme];
 r.setProperty('--c1',a);r.setProperty('--c2',b);
 const b$=document.body;b$.dataset.mode=S.mode;b$.dataset.fx=S.fx;b$.classList.toggle('dim',S.dim);b$.classList.toggle('noflash',!S.flash);
 const d=S.mode==='discret';
 r.setProperty('--bs',(d?S.size*.5:S.size)+'px');
 btn.style.clipPath=SHAPES[S.shape];
 wrap.style.opacity=(d?Math.min(S.op,30):S.op)/100;
 if(S.mode!=='mouvant'){wrap.style.left='50%';wrap.style.top='50%'}
 Snd.vol=S.vol/100;
 $('#sc').hidden=!S.sec;$('#date').hidden=!S.date;
 clearInterval(hi);
 if(S.theme==='arcenciel')hi=setInterval(()=>{hue=(hue+2)%360;r.setProperty('--c1',`hsl(${hue} 90% 60%)`);r.setProperty('--c2',`hsl(${hue+50} 85% 40%)`)},60);
 tickClock();renderChip();
}
const pct=i=>i.style.setProperty('--p',(i.value-i.min)/(i.max-i.min)*100+'%');
function build(){
 const f=$('#form'),M=Object.fromEntries(SCHEMA.map(r=>[r[0],r]));
 GROUPS.forEach(([title,keys])=>{
  const h=document.createElement('div');h.className='gh';h.textContent=title;
  const g=document.createElement('div');g.className='grp';
  keys.forEach(k=>{
   const [,l,t,a,b,c]=M[k];
   if(t==='dur'){g.append(buildDur(l));return}
   const sg=t==='select'&&SEG.has(k),w=document.createElement(sg?'div':'label');
   if(t==='range')w.className='r';
   w.innerHTML=`<span>${l}</span>${t==='range'?`<em id="v-${k}">${S[k]}${UNIT[k]||''}</em>`:''}`;
   let i;
   if(sg){i=document.createElement('div');i.className='seg';a.forEach(([v,n])=>{const x=document.createElement('button');x.type='button';x.textContent=n;x.className=S[k]===v?'on':'';x.onclick=()=>{S[k]=v;[...i.children].forEach(y=>y.classList.toggle('on',y===x));vb(8);save();apply()};i.append(x)})}
   else{
    if(t==='select'){i=document.createElement('select');a.forEach(([v,n])=>i.add(new Option(n,v)));i.value=S[k]}
    else if(t==='range'){i=document.createElement('input');i.type='range';i.min=a;i.max=b;i.step=c;i.value=S[k];pct(i)}
    else if(t==='time'){i=document.createElement('input');i.type='time';i.step=60;i.value=S[k]}
    else{i=document.createElement('input');i.type='checkbox';i.checked=S[k]}
    i.id='f-'+k;
    const on=()=>{
     S[k]=t==='toggle'?i.checked:t==='range'?+i.value:i.value;
     if(t==='time'&&!i.value){S[k]=D[k];return}
     const v=$('#v-'+k);if(v)v.textContent=S[k]+(UNIT[k]||'');if(t==='range')pct(i);if(t==='toggle')vb(8);
     save();apply();
     if(k==='notif')askNotif(true);
     if(k==='aOn'||k==='aRep')armAlarm(k==='aOn'&&S.aOn);
     if(k==='aTime'){if(!S.aOn){S.aOn=true;const c=$('#f-aOn');if(c)c.checked=true}armAlarm(true)}
     if(k==='keepOn')updateLock();
    };
    i[t==='time'?'onchange':'oninput']=on;
   }
   w.append(i);g.append(w);
  });
  f.append(h,g);
 });
}
function buildDur(label){
 const w=document.createElement('div');w.className='r dur';
 w.innerHTML=`<span>${label}</span><em id="v-dv"></em>`;
 const seg=document.createElement('div');seg.className='seg';
 [['s','Secondes'],['m','Minutes']].forEach(([v,n])=>{const x=document.createElement('button');x.type='button';x.textContent=n;x.dataset.u=v;x.className=S.du===v?'on':'';x.onclick=()=>{S.du=v;sync();vb(8);save()};seg.append(x)});
 const ctl=document.createElement('div');ctl.className='ctl';
 const mk=(t,d)=>{const b=document.createElement('button');b.type='button';b.className='step';b.textContent=t;b.setAttribute('aria-label',d<0?'Diminuer':'Augmenter');b.onclick=()=>{S.dv=Math.min(60,Math.max(1,S.dv+d));sync();vb(8);save()};return b};
 const rg=document.createElement('input');rg.type='range';rg.min=1;rg.max=60;rg.step=1;rg.id='f-dv';
 rg.oninput=()=>{S.dv=+rg.value;sync();save()};
 ctl.append(mk('−',-1),rg,mk('+',1));
 function sync(){rg.value=S.dv;pct(rg);$('#v-dv').textContent=S.dv+(S.du==='m'?' min':' s');[...seg.children].forEach(x=>x.classList.toggle('on',x.dataset.u===S.du))}
 w.append(seg,ctl);setTimeout(sync);return w;
}

/* ---------- Session anti-endormissement ---------- */
/* Avertissement son : on ne peut pas lire le volume du téléphone, donc on le rappelle. */
function volHint(){if(S.vol===0)toast('Le volume de l’app est à 0 : monte-le dans les réglages.','warn');else toast('🔊 Monte le volume du téléphone et coupe le mode silencieux, sinon tu n’entendras pas la sirène.','warn')}
function setSt(s){st=s;document.body.dataset.state=s}
function next(){cur=Math.max(800,delaySec()*1000*(S.mode==='aleatoire'?.5+Math.random()*.5:1));dl=Date.now()+cur;warnPlayed=false}
function sndTap(){if(S.mode!=='discret')Snd.tap(S.tap)}
async function askNotif(explicit){
 if(!S.notif||!('Notification' in window))return;
 if(Notification.permission==='default'){try{await Notification.requestPermission()}catch(e){}}
 if(Notification.permission==='denied'&&explicit&&!deniedShown){deniedShown=true;toast('Notifications bloquées : autorise-les dans les réglages du navigateur.','warn')}
}
async function lock(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){}}
function unlock(){if(wake){try{wake.release()}catch(e){}wake=null}}
function updateLock(){const want=st==='run'||st==='alarm'||(S.keepOn&&((S.aOn&&S.aNext)||S.aSnz));want?lock():unlock()}
function start(){
 Snd.unlock();taps=0;$('#taps').textContent=0;t0=Date.now();next();setSt('run');
 $('#stop').hidden=false;btn.textContent='Appuie';updateLock();askNotif(false);sndTap();volHint();
}
function move(){wrap.style.left=(18+Math.random()*64)+'%';wrap.style.top=(18+Math.random()*64)+'%'}
function ripple(){if(S.fx!=='ripple')return;const s=document.createElement('span');s.className='rp';btn.append(s);setTimeout(()=>s.remove(),600)}
function tap(){
 if(st==='idle')return start();
 if(st==='alarm')return dismiss();
 taps++;$('#taps').textContent=taps;next();document.body.classList.remove('warn');
 sndTap();vb(VL[S.vlen]);ripple();if(S.mode==='mouvant')move();
}

/* ---------- Notification système (jolie) ---------- */
const abs=p=>new URL(p,location.href).href;
async function notify(r){
 if(!S.notif||!('Notification' in window)||Notification.permission!=='granted')return;
 const clock=r==='clock',test=r==='test',now=hm(new Date(),false);
 const title=clock?`⏰ Il est ${now}`:'🚨 Réveille-toi !';
 const body=clock?`Ton alarme de ${alarmLabel()} sonne.\nAppuie pour couper la sirène.`:test?'Ceci est un aperçu de la notification.':`Tu n’as plus appuyé depuis ${durLabel(cur)}.\nAppuie pour couper la sirène.`;
 const o={body,icon:abs('icons/icon-192.png'),badge:abs('icons/badge-96.png'),image:abs('icons/notif-banner.png'),tag:'talcoawake',renotify:true,requireInteraction:true,silent:false,timestamp:Date.now(),vibrate:[300,120,300,120,600],data:{reason:r}};
 try{
  const reg='serviceWorker' in navigator?await navigator.serviceWorker.getRegistration():null;
  if(reg&&reg.active){o.actions=[{action:'awake',title:'Je suis réveillé'}].concat(clock?[{action:'snooze',title:`Reporter ${S.snz} min`}]:[]);await reg.showNotification(title,o);return}
 }catch(e){}
 try{delete o.actions;new Notification(title,o)}catch(_){}
}
async function closeNotif(){try{const reg=await navigator.serviceWorker.getRegistration();if(reg){(await reg.getNotifications({tag:'talcoawake'})).forEach(n=>n.close())}}catch(e){}}

/* ---------- Alerte plein écran ---------- */
function showAlert(r,prev){
 const clock=r==='clock';
 setTxt($('#al-title'),prev?'Aperçu de l’alerte':'Réveille-toi !');
 setTxt($('#al-sub'),clock?`Alarme de ${alarmLabel()}`:`Tu n’as plus appuyé depuis ${durLabel(cur||delaySec()*1000)}.`);
 setTxt($('#al-ok'),prev?'Fermer l’aperçu':clock?'Arrêter l’alarme':'Je suis réveillé');
 const s=$('#al-sec');s.hidden=prev;setTxt(s,clock?`Reporter de ${S.snz} min`:'Terminer la session');
 $('#alert').classList.add('open');tickClock();$('#al-hint').hidden=prev;
}
function hideAlert(){$('#alert').classList.remove('open')}
function startVib(){const VP=[[60],[120,100,120],[200,100,200,100,200],[350,100,350,100,350],[500,150,500,150,500]];let i=0;const go=()=>vb(VP[Math.min(i++,VP.length-1)]);go();vi=setInterval(go,2000)}
function alarm(r){
 reason=r||'miss';wasRun=st==='run';
 setSt('alarm');document.body.classList.remove('warn');btn.textContent='Réveillé !';
 if(Snd.blocked()){Snd.unlock();toast('Son bloqué : touche l’écran pour activer la sonnerie.','warn')}
 Snd.ring(reason==='clock'?S.aSnd:S.alarm,{esc:S.esc,escT:S.escT,ramp:S.ramp,skipIntro:reason==='miss'&&warnPlayed});
 clearInterval(vi);startVib();notify(reason);showAlert(reason,false);updateLock();
}
function quiet(){Snd.stop();clearInterval(vi);vi=null;if(navigator.vibrate)try{navigator.vibrate(0)}catch(e){}}
function dismiss(){
 if(previewing){previewing=false;hideAlert();closeNotif();return}
 if(st!=='alarm')return;
 closeNotif();hideAlert();quiet();
 if(reason==='miss'||wasRun)start();else stopAll();
}
function stopAll(){
 quiet();closeNotif();hideAlert();previewing=false;setSt('idle');document.body.classList.remove('warn');$('#stop').hidden=true;
 btn.textContent='Démarrer';$('#bar i').style.transform='scaleX(1)';updateLock();
}

/* ---------- Boucle principale ---------- */
setInterval(()=>{
 const now=Date.now(),sc=now/1000|0;
 if(sc!==lastSec){lastSec=sc;tickClock();renderChip()}
 checkAlarms(now);
 if(st==='idle')return;
 $('#time').textContent=fmt((now-t0)/1000|0);
 if(st!=='run')return;
 const l=dl-now;$('#bar i').style.transform=`scaleX(${Math.max(0,l/cur)})`;
 if(l<=0)return alarm('miss');
 const win=Math.min(S.warn*1000,cur*.5),w=l<win;
 document.body.classList.toggle('warn',w);
 if(w&&now-lastW>=450){lastW=now;if(S.mode!=='discret'){Snd.warn(1-l/win);warnPlayed=true}vb(60)}
},100);

/* ---------- Toasts ---------- */
function toast(msg,kind){
 const box=$('#toasts');while(box.children.length>2)box.firstChild.remove();
 const t=document.createElement('div');t.className='toast '+(kind||'');t.textContent=msg;box.append(t);
 requestAnimationFrame(()=>t.classList.add('in'));
 setTimeout(()=>{t.classList.remove('in');setTimeout(()=>t.remove(),400)},3200);
}

/* ---------- Hors-connexion ---------- */
const ALL=[...ASSETS.core,...ASSETS.extra];
const key=u=>new URL(u,location.href).pathname;
async function offRefresh(){
 const el=$('#off-s');
 if(!('caches' in window)){el.textContent='Ouvre l’app via https pour l’installer';return null}
 try{
  const c=await caches.open(ASSETS.v),k=await c.keys(),h=new Set(k.map(r=>new URL(r.url).pathname));
  const miss=ALL.filter(u=>!h.has(key(u)));
  el.textContent=miss.length?`${ALL.length-miss.length}/${ALL.length} fichiers`:'Prêt ✓';el.dataset.ok=miss.length?'0':'1';return miss;
 }catch(e){el.textContent='Indisponible';return null}
}
async function offDownload(silent){
 if(!('caches' in window)){if(!silent)toast('Ouvre l’app depuis un site (https) pour la télécharger. Le fichier index.html fonctionne aussi tel quel, sans connexion.','warn');return}
 if(!navigator.onLine){if(!silent)toast('Pas de connexion pour télécharger','warn');return}
 const el=$('#off-s');let miss=await offRefresh();if(!miss)return;
 if(!miss.length){if(!silent)toast('Déjà prêt hors-connexion ✓','ok');return}
 const c=await caches.open(ASSETS.v);let done=ALL.length-miss.length;
 for(let i=0;i<miss.length;i+=4){await Promise.all(miss.slice(i,i+4).map(u=>c.add(u).then(()=>{},()=>{}).then(()=>{done++;el.textContent=`${Math.min(done,ALL.length)}/${ALL.length} fichiers`})))}
 miss=await offRefresh();
 if(!silent||!miss||!miss.length)toast(miss&&miss.length?'Téléchargement incomplet, réessaie avec du réseau':'App téléchargée : prête hors-connexion ✓',miss&&miss.length?'warn':'ok');
}

/* ---------- Événements ---------- */
btn.onclick=tap;$('#stop').onclick=stopAll;
$('#al-ok').onclick=dismiss;
$('#al-sec').onclick=()=>{if(reason==='clock')snooze();else stopAll()};
const sh=$('#sheet'),sc=$('#scrim'),op=o=>{sh.classList.toggle('open',o);sc.classList.toggle('open',o);if(o)sh.scrollTop=0};
$('#gear').onclick=()=>op(!sh.classList.contains('open'));$('#close').onclick=sc.onclick=()=>op(false);
$('#chip').onclick=()=>op(true);
let y0=null;const tp=$('.top');
tp.ontouchstart=e=>{y0=e.touches[0].clientY;sh.classList.add('drag')};
tp.ontouchmove=e=>{if(y0!==null)sh.style.transform=`translateY(${Math.max(0,e.touches[0].clientY-y0)}px)`};
tp.ontouchend=e=>{if(y0===null)return;const d=e.changedTouches[0].clientY-y0;y0=null;sh.classList.remove('drag');sh.style.transform='';if(d>90)op(false)};
function stopTest(){clearTimeout(testT);testing=false;if(st!=='alarm'){Snd.stop();if(navigator.vibrate)try{navigator.vibrate(0)}catch(e){}}$('#test').textContent='Tester la sonnerie'}
$('#test').onclick=()=>{
 if(st==='alarm')return;if(testing)return stopTest();
 Snd.unlock();testing=true;$('#test').textContent='Arrêter le test';volHint();
 Snd.ring(S.aOn?S.aSnd:S.alarm,{esc:S.esc,escT:S.escT,ramp:S.ramp});vb([400,100,400]);
 testT=setTimeout(stopTest,((S.esc?S.escT:0)+Math.min(S.ramp,10))*1000+1500);
};
$('#prev').onclick=()=>{if(st==='alarm')return;op(false);previewing=true;reason='miss';showAlert('miss',true);askNotif(true).then(()=>notify('test'))};
$('#off-dl').onclick=()=>offDownload(false);
$('#reset').onclick=()=>{try{localStorage.removeItem('talcoawake')}catch(e){}location.reload()};
let ip;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('#inst').hidden=false});
$('#inst').onclick=()=>ip&&ip.prompt();
addEventListener('appinstalled',()=>{$('#inst').hidden=true;toast('App installée','ok');offDownload(true)});
addEventListener('pointerdown',()=>Snd.unlock(),{passive:true});
addEventListener('online',()=>offDownload(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateLock();checkAlarms(Date.now());tickClock();renderChip()}});
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
 navigator.serviceWorker.addEventListener('message',e=>{const t=e.data&&e.data.type;if(t==='awake')dismiss();else if(t==='snooze'){reason==='clock'&&st==='alarm'?snooze():dismiss()}});
}
build();apply();
if(S.aOn&&S.aNext&&Date.now()-S.aNext>120000){toast('Alarme manquée pendant que l’app était fermée','warn');advanceAlarm()}
else if(S.aOn&&!S.aNext)armAlarm(false);
updateLock();
setTimeout(()=>offRefresh().then(m=>{if(m&&m.length)offDownload(true)}),2500);
