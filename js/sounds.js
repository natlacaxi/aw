/* Sons : tous les sons d'alerte sont en crescendo (le volume monte progressivement). */
const Snd={vol:.7,ac:null,bus:null,iv:null,to:null,sir:null,
 unlock(){try{if(!this.ac)this.ac=new(window.AudioContext||window.webkitAudioContext)();if(this.ac.state==='suspended')this.ac.resume()}catch(e){}},
 t(f,d,ty='sine',v=.3,at=0,f2,dest){this.unlock();const a=this.ac;if(!a)return;const o=a.createOscillator(),g=a.createGain(),n=a.currentTime+at;
  o.type=ty;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+d);
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(Math.max(.0002,v*this.vol),n+.01);g.gain.exponentialRampToValueAtTime(.0001,n+d);
  o.connect(g);g.connect(dest||a.destination);o.start(n);o.stop(n+d+.05)},
 tap(k){const t=(f,d,ty,v,at,f2)=>this.t(f,d,ty,v,at,f2);({bip:()=>t(880,.12),clic:()=>t(1800,.03,'square',.15),pop:()=>t(500,.1,'sine',.35,0,120),cloche:()=>{t(1320,.6,'sine',.25);t(1980,.5,'sine',.12)}}[k]||(()=>{}))()},
 /* Bip d'avertissement : p va de 0 à 1 pendant la fenêtre d'avertissement -> plus fort et plus aigu à chaque bip. */
 warn(p){p=Math.min(1,Math.max(0,p));this.t(480+p*420,.11,'triangle',.16+.55*p)},
 /* Bus d'alerte : le gain monte de façon exponentielle (montée perçue comme régulière). */
 _bus(from,sec){const a=this.ac;if(!a)return null;if(!this.bus){this.bus=a.createGain();this.bus.connect(a.destination)}
  const g=this.bus.gain,n=a.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(Math.max(.03,from),n);g.exponentialRampToValueAtTime(1,n+Math.max(.5,sec));return this.bus},
 pat(k,b){const t=(f,d,ty,v,at,f2)=>this.t(f,d,ty,v,at,f2,b);
  return({bip:[260,()=>t(1500,.12,'square',.32)],cloche:[700,()=>{t(1046,.6,'sine',.5);t(1568,.5,'sine',.25,.1)}],klaxon:[600,()=>t(220,.45,'square',.4)]})[k]||[260,()=>t(1500,.12,'square',.32)]},
 /* Sonnerie : bips (crescendo) pendant escT secondes, puis sirène d'alerte (crescendo). */
 ring(kind,o={}){this.stop();this.unlock();const a=this.ac;if(!a)return;
  const esc=o.esc!==false,escT=Math.max(1,o.escT||3),ramp=Math.max(2,o.ramp||6);
  let first=kind;if(kind==='sirene')first=(esc&&!o.skipIntro)?'bip':null;
  if(!first){this.siren(ramp);return}
  const b=this._bus(.05,esc?escT:ramp),p=this.pat(first,b);
  p[1]();this.iv=setInterval(p[1],p[0]);
  if(esc)this.to=setTimeout(()=>{clearInterval(this.iv);this.iv=null;this.siren(ramp)},escT*1000)},
 /* Sirène type alerte aérienne : son grave -> aigu -> grave en boucle, volume qui monte. */
 siren(ramp){const a=this.ac;if(!a)return;this._stopSiren();
  const b=this._bus(.12,ramp),out=a.createGain(),lp=a.createBiquadFilter(),g2=a.createGain(),ld=a.createGain();
  out.gain.value=.55*this.vol;lp.type='lowpass';lp.frequency.value=2400;g2.gain.value=.4;ld.gain.value=240;
  const o1=a.createOscillator(),o2=a.createOscillator(),l=a.createOscillator();
  o1.type='sawtooth';o2.type='square';l.type='triangle';l.frequency.value=.2;o1.frequency.value=o2.frequency.value=640;
  l.connect(ld);ld.connect(o1.frequency);ld.connect(o2.frequency);
  o1.connect(out);o2.connect(g2);g2.connect(out);out.connect(lp);lp.connect(b);
  const n=a.currentTime;o1.start(n);o2.start(n);l.start(n);this.sir={nodes:[o1,o2,l],out}},
 _stopSiren(){const s=this.sir;if(!s)return;this.sir=null;const n=this.ac.currentTime;
  try{s.out.gain.cancelScheduledValues(n);s.out.gain.setTargetAtTime(0,n,.03)}catch(e){}
  s.nodes.forEach(x=>{try{x.stop(n+.25)}catch(e){}})},
 stop(){clearInterval(this.iv);this.iv=null;clearTimeout(this.to);this.to=null;this._stopSiren();
  if(this.bus&&this.ac){const n=this.ac.currentTime;try{this.bus.gain.cancelScheduledValues(n);this.bus.gain.setTargetAtTime(0,n,.02)}catch(e){}}}};
