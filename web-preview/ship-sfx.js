// Spacecraft soundscape built from real recorded clips (CC0, see assets/audio/ship/LICENSES.md).
// No synthesized beeps: cabin ambience loop, reactor rumble that follows speed, boost roar, and
// recorded foley for launch / pickup / docking / gates / crash. Alarms are low, muted thuds like film sound design.
// Everything routes through GameAudio.sfxGain so master mute and the limiter still apply.
export const AMBIENT_LEVELS=[0,.5,1,1.6],AMBIENT_LABELS=['ปิด','เบา','กลาง','ดัง'];
const BASE=new URL('./assets/audio/ship/',import.meta.url);
const FILES=['cabin','engine','idle','boost','thruster','elec','door_open','door_close','field_a','field_b','impact','crunch','boom','boom2'];
export class ShipSfx{
 constructor(audio){this.audio=audio;this.ready=false;this.loading=false;this.level=2;this.buf={};this.lowTimer=0;this.rockTimer=0;this.zoneTimer=0;this.boostWas=false;this.engLevel=0;
  try{const v=localStorage.getItem('scp-ambient3');if(v!==null&&AMBIENT_LEVELS[Number(v)]!==undefined)this.level=Number(v)}catch{}}
 setLevel(n){this.level=((n%4)+4)%4;try{localStorage.setItem('scp-ambient3',String(this.level))}catch{}if(this.ready)this.bus.gain.setTargetAtTime(AMBIENT_LEVELS[this.level],this.ctx.currentTime,.2)}
 init(){const a=this.audio,ctx=a.context;if(this.ready)return true;if(!ctx||!a.sfxGain||this.loading)return false;this.loading=true;this.ctx=ctx;
  this.bus=ctx.createGain();this.bus.gain.value=AMBIENT_LEVELS[this.level];this.bus.connect(a.sfxGain);
  // small cabin reverb to glue the clips into one space
  const len=Math.round(ctx.sampleRate*.5),ir=ctx.createBuffer(2,len,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.4)}
  this.verb=ctx.createConvolver();this.verb.buffer=ir;this.wet=ctx.createGain();this.wet.gain.value=.16;this.verb.connect(this.wet).connect(this.bus);
  Promise.all(FILES.map(async n=>{try{const r=await fetch(new URL(n+'.ogg',BASE));this.buf[n]=await ctx.decodeAudioData(await r.arrayBuffer())}catch{}})).then(()=>{this.startLoops();this.ready=true}).catch(()=>{});
  return false}
 // one-shot with optional pitch, gain, delay, filter, destination and reverb send
 shot(name,{g=.5,rate=1,delay=0,lp=0,dest=null,send=.25}={}){if(!this.ready||this.audio.muted)return;const b=this.buf[name];if(!b)return;const ctx=this.ctx,t=ctx.currentTime+delay,s=ctx.createBufferSource(),gain=ctx.createGain();s.buffer=b;s.playbackRate.value=rate;gain.gain.value=g;let node=s;if(lp){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.connect(f);node=f}node.connect(gain);gain.connect(dest||this.bus);if(send&&!dest){const x=ctx.createGain();x.gain.value=send;gain.connect(x).connect(this.verb)}s.start(t)}
 loop(name,g,dest=null){const b=this.buf[name];if(!b)return null;const ctx=this.ctx,s=ctx.createBufferSource(),gain=ctx.createGain();s.buffer=b;s.loop=true;gain.gain.value=g;s.connect(gain).connect(dest||this.bus);s.start(0,Math.random()*b.duration);return {s,gain}}
 startLoops(){const ctx=this.ctx;
  this.cabin=this.loop('cabin',.55);
  this.elec=this.loop('elec',.03);
  // reactor rumble follows speed: pitch, level and brightness
  this.engF=ctx.createBiquadFilter();this.engF.type='lowpass';this.engF.frequency.value=500;this.engF.connect(this.bus);this.eng=this.loop('engine',0,this.engF);
  this.idle=this.loop('idle',.12);
  this.roarF=ctx.createBiquadFilter();this.roarF.type='lowpass';this.roarF.frequency.value=900;this.roarF.connect(this.bus);this.roar=this.loop('boost',0,this.roarF)}
 setEngine(level,boost){if(!this.ready){this.init();return}const t=this.ctx.currentTime,l=Math.max(0,Math.min(1,level));this.engLevel=l;
  if(this.eng){this.eng.gain.gain.setTargetAtTime(.12+l*.7,t,.35);this.eng.s.playbackRate.setTargetAtTime(.8+l*.45+(boost?.2:0),t,.4);this.engF.frequency.setTargetAtTime(400+l*3200,t,.4)}
  if(this.idle)this.idle.gain.gain.setTargetAtTime(.14*(1-l*.6),t,.4);
  if(this.roar){this.roar.gain.gain.setTargetAtTime(boost?.35+l*.35:0,t,boost?.15:.6);this.roarF.frequency.setTargetAtTime(boost?2600:700,t,.3)}
  if(boost&&!this.boostWas){this.shot('thruster',{g:.5,send:.35});this.shot('boom2',{g:.4,delay:.02})}this.boostWas=!!boost}
 // listener follows the pilot's head so positional alarms come from the right side of the room
 setListener(pos,fwd,up){if(!this.ctx)return;const L=this.ctx.listener;if(L.positionX){L.positionX.value=pos.x;L.positionY.value=pos.y;L.positionZ.value=pos.z;L.forwardX.value=fwd.x;L.forwardY.value=fwd.y;L.forwardZ.value=fwd.z;L.upX.value=up.x;L.upY.value=up.y;L.upZ.value=up.z}}
 // cockpit UI: very quiet mechanical ticks, nothing musical
 ui(kind){if(!this.init())return;
  if(kind==='click')this.shot('impact',{g:.12,rate:2.6,lp:5200,send:.1});
  else if(kind==='confirm')this.shot('door_close',{g:.16,rate:1.6,lp:6000,send:.15});
  else if(kind==='deny')this.shot('impact',{g:.22,rate:.7,lp:1400,send:.2});
  else if(kind==='toggle')this.shot('impact',{g:.12,rate:2,lp:4200,send:.1});
  else if(kind==='open')this.shot('door_open',{g:.18,rate:1.3,lp:6000,send:.15});
  else if(kind==='warn')this.shot('field_b',{g:.35,rate:.8,send:.35})}
 event(name){if(!this.init())return;
  if(name==='launch'){this.shot('door_open',{g:.45,rate:.8,send:.4});this.shot('thruster',{g:.28,delay:.15,send:.4})}
  else if(name==='pickup'){this.shot('field_a',{g:.5,send:.4});this.shot('door_close',{g:.3,rate:.9,delay:.5})}
  else if(name==='release'){this.shot('door_open',{g:.5,rate:.7});this.shot('boom',{g:.25,delay:.05,lp:600})}
  else if(name==='dropReady'){this.shot('field_b',{g:.2,rate:1.3,send:.3})}
  else if(name==='gate'){this.shot('field_b',{g:.4,rate:1.05,send:.5})}
  else if(name==='delivered'){this.shot('door_close',{g:.5,rate:.8});this.shot('field_a',{g:.35,delay:.25,rate:.9,send:.5})}
  else if(name==='complete'){this.shot('field_a',{g:.4,rate:.8,send:.6});this.shot('field_b',{g:.35,delay:.35,rate:.75,send:.6})}
  else if(name==='crash')this.crash();
  else if(name==='gameOver'){this.shot('boom2',{g:.55,lp:900});this.shot('field_b',{g:.3,delay:.1,rate:.5,send:.5})}
  else if(name==='countdown'){this.shot('door_close',{g:.1,rate:2,lp:4500,send:.2})}}
 crash(){this.shot('impact',{g:.9,rate:.8,send:.4});this.shot('crunch',{g:.7,delay:.03,send:.4});this.shot('boom',{g:.8,delay:.02,lp:900});this.shot('field_b',{g:.25,delay:.4,rate:.45,send:.6})}
 // alarms, ticking things (call every frame)
 update(dt,{energy=1,playing=false,rock=null,zoneNear=0}={}){if(!this.ready||this.audio.muted)return;const ctx=this.ctx;
  // low energy: slow, muted heartbeat-style thud like film sound design; faster as the tank empties
  if(playing&&energy<.25){this.lowTimer-=dt;if(this.lowTimer<=0){this.lowTimer=.7+energy*3;this.shot('boom',{g:.5,lp:420,rate:1.1,send:.4});this.shot('boom',{g:.35,lp:420,rate:1.3,delay:.22,send:.4})}}else this.lowTimer=0;
  // nearest rock: positioned ticking from its direction; faster when close
  if(playing&&rock&&rock.dist<60){this.rockTimer-=dt;if(this.rockTimer<=0){const near=1-Math.max(0,rock.dist-8)/52;this.rockTimer=.25+(1-near)*1.0;const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=6;p.rolloffFactor=.8;p.positionX.value=rock.x;p.positionY.value=rock.y;p.positionZ.value=rock.z;p.connect(this.audio.sfxGain);this.shot('impact',{g:.2+near*.35,rate:1.7+near*.5,lp:3500,dest:p});setTimeout(()=>p.disconnect(),700)}}else this.rockTimer=0;
  // approaching the edge of the play zone
  if(zoneNear>.01){this.zoneTimer-=dt;if(this.zoneTimer<=0){this.zoneTimer=1.1-zoneNear*.6;this.shot('field_b',{g:.08+zoneNear*.18,rate:.7,send:.4})}}}
}
