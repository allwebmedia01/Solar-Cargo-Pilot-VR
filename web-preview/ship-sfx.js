// Spacecraft engine and boost loops built from recorded clips (CC0, see assets/audio/ship/LICENSES.md).
// Repeating ambient, warning, UI and event sounds are intentionally disabled for a restrained mix.
// Everything routes through GameAudio.sfxGain so master mute and the limiter still apply.
export const AMBIENT_LEVELS=[0,.5,1,1.6],AMBIENT_LABELS=['ปิด','เบา','กลาง','ดัง'];
const BASE=new URL('./assets/audio/ship/',import.meta.url);
const FILES=['engine','boost'];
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
  // reactor rumble follows speed: pitch, level and brightness
  this.engF=ctx.createBiquadFilter();this.engF.type='lowpass';this.engF.frequency.value=500;this.engF.connect(this.bus);this.eng=this.loop('engine',0,this.engF);
  this.roarF=ctx.createBiquadFilter();this.roarF.type='lowpass';this.roarF.frequency.value=900;this.roarF.connect(this.bus);this.roar=this.loop('boost',0,this.roarF)}
 setEngine(level,boost){if(!this.ready){this.init();return}const t=this.ctx.currentTime,l=Math.max(0,Math.min(1,level));this.engLevel=l;
  if(this.eng){this.eng.gain.gain.setTargetAtTime(.12+l*.7,t,.35);this.eng.s.playbackRate.setTargetAtTime(.8+l*.45+(boost?.2:0),t,.4);this.engF.frequency.setTargetAtTime(400+l*3200,t,.4)}
  if(this.roar){this.roar.gain.gain.setTargetAtTime(boost?.22+l*.18:0,t,boost?.3:.6);this.roarF.frequency.setTargetAtTime(boost?1050:520,t,.4)}
  this.boostWas=!!boost}
 // listener follows the pilot's head so positional alarms come from the right side of the room
 setListener(pos,fwd,up){if(!this.ctx)return;const L=this.ctx.listener;if(L.positionX){L.positionX.value=pos.x;L.positionY.value=pos.y;L.positionZ.value=pos.z;L.forwardX.value=fwd.x;L.forwardY.value=fwd.y;L.forwardZ.value=fwd.z;L.upX.value=up.x;L.upY.value=up.y;L.upZ.value=up.z}}
 // cockpit UI: very quiet mechanical ticks, nothing musical
 ui(kind){if(!this.init())return;
  if(kind==='click'||kind==='toggle')return;
  else if(kind==='confirm')this.shot('door_close',{g:.09,rate:.8,lp:900,send:.08});
  else if(kind==='deny')this.shot('impact',{g:.08,rate:.62,lp:650,send:.08});
  else if(kind==='open')this.shot('door_open',{g:.12,rate:.82,lp:1100,send:.1});
  else if(kind==='warn')this.shot('field_b',{g:.35,rate:.8,send:.35})}
 event(_name){}
 crash(){}
 // alarms, ticking things (call every frame)
 update(dt,{energy=1,playing=false,rock=null,zoneNear=0}={}){if(!this.ready||this.audio.muted)return;const ctx=this.ctx;
  // Repeating low-energy, proximity and boundary alerts sounded arcade-like.
  // Keep gameplay audio to the continuous engine/boost loops and selected music.
 }
}
