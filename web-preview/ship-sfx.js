// Procedural sci-fi spacecraft soundscape (no audio files). Layers:
//  - cockpit ambience: power hum, air circulation, sparse instrument blips, cabin reverb
//  - engine: reactor rumble, turbine whine that climbs with speed, boost whoosh
//  - cockpit UI: console clicks, confirm / deny / toggle chirps
//  - event foley: capsule launch latch, magnet pickup, gate whoosh, docking clamp, hull crash + air leak
//  - alarms: low-energy pulse, positional proximity warning from the nearest rock, zone warning
// Everything routes through GameAudio.sfxGain so master mute / limiter still apply.
export const AMBIENT_LEVELS=[0,.5,1,1.6],AMBIENT_LABELS=['ปิด','เบา','กลาง','ดัง'];
export class ShipSfx{
 constructor(audio){this.audio=audio;this.ready=false;this.level=0;this.rockTimer=0;this.lowTimer=0;this.blipTimer=3;this.lastRock=null;this.boostWas=false;
  try{const v=localStorage.getItem('scp-ambient2');if(v!==null&&AMBIENT_LEVELS[Number(v)]!==undefined)this.level=Number(v)}catch{}}
 setLevel(n){this.level=((n%4)+4)%4;try{localStorage.setItem('scp-ambient2',String(this.level))}catch{}if(this.ready)this.bus.gain.setTargetAtTime(AMBIENT_LEVELS[this.level],this.ctx.currentTime,.2)}
 init(){const a=this.audio,ctx=a.context;if(this.ready||!ctx||!a.sfxGain)return this.ready;this.ctx=ctx;
  this.bus=ctx.createGain();this.bus.gain.value=AMBIENT_LEVELS[this.level];this.bus.connect(a.sfxGain);
  // cabin reverb: short, dense, slightly metallic
  const len=Math.round(ctx.sampleRate*.55),ir=ctx.createBuffer(2,len,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,3.2)*(1+.35*Math.sin(i*.07))}}
  this.verb=ctx.createConvolver();this.verb.buffer=ir;this.wet=ctx.createGain();this.wet.gain.value=.5;this.verb.connect(this.wet).connect(this.bus);
  // buffers
  this.pink=this.noiseBuffer(4,true);this.white=this.noiseBuffer(2,false);
  // ambience: air circulation (looped pink noise, slow swell)
  this.air=ctx.createBufferSource();this.air.buffer=this.pink;this.air.loop=true;const af=ctx.createBiquadFilter();af.type='lowpass';af.frequency.value=520;af.Q.value=.4;this.airGain=ctx.createGain();this.airGain.gain.value=.05;this.air.connect(af).connect(this.airGain).connect(this.bus);this.air.start();
  const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.11;lg.gain.value=.018;lfo.connect(lg).connect(this.airGain.gain);lfo.start();
  // power hum with beating partials
  this.humGain=ctx.createGain();this.humGain.gain.value=1;this.humGain.connect(this.bus);for(const [f,v,w] of [[50,.03,'sine'],[100.4,.016,'sine'],[150.9,.007,'triangle'],[49.6,.02,'sine']]){const o=ctx.createOscillator(),g=ctx.createGain();o.type=w;o.frequency.value=f;g.gain.value=v;o.connect(g).connect(this.humGain);o.start()}
  // engine: reactor rumble
  this.rumble=ctx.createBufferSource();this.rumble.buffer=this.pink;this.rumble.loop=true;this.rumbleF=ctx.createBiquadFilter();this.rumbleF.type='lowpass';this.rumbleF.frequency.value=140;this.rumbleF.Q.value=.9;this.rumbleG=ctx.createGain();this.rumbleG.gain.value=0;this.rumble.connect(this.rumbleF).connect(this.rumbleG).connect(this.bus);this.rumble.start();
  // engine: turbine whine (two detuned saws through a resonant band-pass, wobble)
  this.turF=ctx.createBiquadFilter();this.turF.type='bandpass';this.turF.Q.value=7;this.turF.frequency.value=700;this.turG=ctx.createGain();this.turG.gain.value=0;this.turF.connect(this.turG).connect(this.bus);this.turbs=[0,1].map(i=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=180+i*2.5;o.connect(this.turF);o.start();return o});
  const wob=ctx.createOscillator(),wg=ctx.createGain();wob.frequency.value=5.3;wg.gain.value=6;wob.connect(wg);this.turbs.forEach(o=>wg.connect(o.frequency));wob.start();
  // boost: roaring band-passed noise
  this.boost=ctx.createBufferSource();this.boost.buffer=this.white;this.boost.loop=true;this.boostF=ctx.createBiquadFilter();this.boostF.type='bandpass';this.boostF.frequency.value=900;this.boostF.Q.value=.9;this.boostG=ctx.createGain();this.boostG.gain.value=0;this.boost.connect(this.boostF).connect(this.boostG).connect(this.bus);this.boost.start();
  this.ready=true;return true}
 noiseBuffer(sec,pink){const ctx=this.ctx,n=Math.round(ctx.sampleRate*sec),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;if(pink){b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}else d[i]=w}return b}
 // ---- helpers
 env(g,t,a,peak,hold,r){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,t+a+hold);g.gain.exponentialRampToValueAtTime(.0001,t+a+hold+r)}
 blip(freq,dur,vol,type='sine',delay=0,to=null,send=.4,dest=null){if(!this.ready||this.audio.muted)return;const ctx=this.ctx,t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);this.env(g,t,.004,vol,dur*.35,dur*.65);o.connect(g);g.connect(dest||this.bus);if(send&&!dest){const s=ctx.createGain();s.gain.value=send;g.connect(s).connect(this.verb)}o.start(t);o.stop(t+dur+.1)}
 burst(dur,vol,{f0=1000,f1=1000,type='bandpass',q=1,delay=0,attack=.005,dest=null,send=.3,buf=null}={}){if(!this.ready||this.audio.muted)return;const ctx=this.ctx,t=ctx.currentTime+delay,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=buf||this.white;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(Math.max(30,f0),t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);this.env(g,t,attack,vol,dur*.25,dur*.75);s.connect(f).connect(g);g.connect(dest||this.bus);if(send&&!dest){const x=ctx.createGain();x.gain.value=send;g.connect(x).connect(this.verb)}s.start(t,Math.random()*1.5);s.stop(t+dur+.1)}
 thud(freq,dur,vol,delay=0){this.blip(freq,dur,vol,'sine',delay,Math.max(24,freq*.4),.25)}
 // ---- continuous layers
 setEngine(level,boost){if(!this.init())return;const ctx=this.ctx,t=ctx.currentTime,l=Math.max(0,Math.min(1,level));
  this.rumbleG.gain.setTargetAtTime(.05+l*.3,t,.3);this.rumbleF.frequency.setTargetAtTime(110+l*380,t,.3);
  this.turG.gain.setTargetAtTime(l*.05+(boost?.03:0),t,.25);this.turF.frequency.setTargetAtTime(560+l*1500+(boost?700:0),t,.35);this.turbs.forEach((o,i)=>o.frequency.setTargetAtTime(150+l*250+(boost?120:0)+i*2.5,t,.35));
  this.boostG.gain.setTargetAtTime(boost?.12+l*.22:0,t,boost?.12:.45);this.boostF.frequency.setTargetAtTime(boost?1700:700,t,.3);
  if(boost&&!this.boostWas){this.burst(1.1,.16,{f0:350,f1:3200,q:.8,attack:.05,send:.5});this.thud(70,.5,.1)}this.boostWas=!!boost}
 // listener follows the pilot's head so positional alarms come from the right side of the room
 setListener(pos,fwd,up){if(!this.ctx)return;const L=this.ctx.listener;if(L.positionX){L.positionX.value=pos.x;L.positionY.value=pos.y;L.positionZ.value=pos.z;L.forwardX.value=fwd.x;L.forwardY.value=fwd.y;L.forwardZ.value=fwd.z;L.upX.value=up.x;L.upY.value=up.y;L.upZ.value=up.z}}
 // ---- UI
 ui(kind){if(!this.init())return;
  if(kind==='click'){this.blip(1900,.045,.05,'square',0,1400,.15);this.burst(.03,.04,{f0:3200,f1:2400,q:2,send:.1})}
  else if(kind==='confirm'){this.blip(880,.09,.05,'sine',0,null,.3);this.blip(1320,.14,.05,'sine',.075,null,.3)}
  else if(kind==='deny'){this.blip(220,.18,.06,'sawtooth',0,150,.2);this.blip(180,.2,.05,'sawtooth',.12,120,.2)}
  else if(kind==='toggle'){this.blip(1200,.05,.045,'triangle',0,1700,.2)}
  else if(kind==='open'){this.blip(660,.1,.04,'sine',0,990,.35);this.burst(.12,.03,{f0:1200,f1:3000,q:1.2})}
  else if(kind==='warn'){for(let i=0;i<2;i++)this.blip(740,.16,.07,'square',i*.2,520,.3)}}
 // ---- game events (names come from Delivery.update)
 event(name){if(!this.init())return;
  if(name==='launch'){this.thud(90,.35,.14);this.burst(.5,.1,{f0:2600,f1:500,q:2,send:.5,delay:.05});this.blip(300,.5,.04,'sawtooth',.1,900,.4)}
  else if(name==='pickup'){this.burst(.35,.07,{f0:300,f1:1800,q:3});this.blip(420,.4,.05,'sine',.05,1100,.5);this.thud(60,.2,.1,.32);this.blip(2100,.04,.05,'square',.34,1900,.2)}
  else if(name==='release'){this.thud(55,.3,.14);this.burst(.2,.09,{f0:3200,f1:900,q:2.5,delay:.02});this.blip(1700,.05,.05,'square',.18,1300,.2)}
  else if(name==='dropReady'){this.blip(990,.12,.045,'sine',0,null,.4);this.blip(1480,.18,.045,'sine',.11,null,.4)}
  else if(name==='gate'){this.burst(.55,.1,{f0:500,f1:2600,q:1.2,attack:.12,send:.6});this.blip(660,.45,.03,'sine',0,1320,.6)}
  else if(name==='delivered'){this.thud(70,.5,.12);this.burst(.6,.07,{f0:2200,f1:500,q:1.6,send:.6});for(const [f,d] of [[523,0],[659,.12],[784,.24],[1047,.36]])this.blip(f,.5,.045,'sine',d,null,.6)}
  else if(name==='complete'){for(const [f,d] of [[392,0],[523,.14],[659,.28],[784,.42],[1047,.6]])this.blip(f,.7,.05,'triangle',d,null,.7);this.burst(1.2,.05,{f0:300,f1:2400,q:.8,attack:.4,send:.7})}
  else if(name==='crash'){this.crash()}
  else if(name==='gameOver'){this.blip(180,1.4,.07,'sawtooth',0,40,.5);this.thud(45,1.2,.14,.05)}
  else if(name==='countdown'){this.blip(880,.12,.06,'sine',0,null,.4)}}
 crash(){this.thud(52,.9,.22);this.burst(.55,.2,{f0:2400,f1:200,type:'lowpass',q:.6,send:.6});this.burst(.3,.12,{f0:5200,f1:1500,q:2.5,delay:.02});
  for(let i=0;i<6;i++)this.blip(2400+Math.random()*2600,.05,.04,'square',.12+i*.07+Math.random()*.05,1200,.4);   // sparking electronics
  this.burst(1.4,.07,{f0:2600,f1:500,q:.7,delay:.35,attack:.12,send:.4});                                       // air leak hiss
  this.blip(1500,.2,.06,'square',.4,1500,.2);this.blip(1500,.2,.06,'square',.7,1500,.2)}
 // ---- alarms & ticking things (call every frame)
 update(dt,{energy=1,playing=false,rock=null,zoneNear=0}={}){if(!this.init()||this.audio.muted)return;const ctx=this.ctx;
  // sparse instrument blips make the cabin feel alive
  this.blipTimer-=dt;if(this.blipTimer<=0){this.blipTimer=4+Math.random()*7;const f=[1480,1760,1976,2349][Math.floor(Math.random()*4)];this.blip(f,.05,.012,'sine',0,null,.5);if(Math.random()<.4)this.blip(f*1.5,.05,.01,'sine',.09,null,.5)}
  // low energy: urgent pulse, faster as it drops
  if(playing&&energy<.25){this.lowTimer-=dt;if(this.lowTimer<=0){this.lowTimer=.55+energy*2.4;this.blip(620,.2,.07,'square',0,460,.25);this.blip(620,.2,.07,'square',.26,460,.25)}}else this.lowTimer=0;
  // proximity warning from the nearest rock, positioned in 3D
  if(playing&&rock&&rock.dist<60){this.rockTimer-=dt;if(this.rockTimer<=0){const near=1-Math.max(0,rock.dist-8)/52;this.rockTimer=.22+(1-near)*.9;const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=6;p.rolloffFactor=.8;p.positionX.value=rock.x;p.positionY.value=rock.y;p.positionZ.value=rock.z;p.connect(this.audio.sfxGain);this.blip(520+near*520,.08,.1,'triangle',0,null,0,p);setTimeout(()=>p.disconnect(),400)}}else this.rockTimer=0;
  // walking toward the edge of the play zone
  if(zoneNear>.01){this.zoneTimer=(this.zoneTimer||0)-dt;if(this.zoneTimer<=0){this.zoneTimer=.7-zoneNear*.45;this.blip(300+zoneNear*260,.22,.03+zoneNear*.04,'sine',0,null,.5)}}}
}
