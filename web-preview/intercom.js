// Mission-control intercom. Plays optional voice clips from assets/audio/voice/<id>.mp3
// through a radio chain (band-pass, soft drive, hiss, squelch clicks). Missing files are skipped silently.
export const LINES={
 welcome:'ยินดีต้อนรับสู่ โซลาร์ คาร์โก ไพลอต วีอาร์ เกมจำลองการขนส่งสัมภาระในระบบสุริยะ จากศูนย์วิทยาศาสตร์เพื่อการศึกษานครสวรรค์ กรมส่งเสริมการเรียนรู้ กระทรวงศึกษาธิการ เลือกดาวปลายทางเพื่อเริ่มภารกิจ',
 guide:'วิธีเล่น บินไปรับแคปซูลสีทอง จากนั้นบินตามเส้นสีฟ้าไปยังดาวปลายทาง ระวังพลังงาน ยิ่งเร่งความเร็วยิ่งใช้พลังงานมาก เมื่อถึงวงสีทองให้กดปล่อยสัมภาระ ส่งให้ครบสองใบ แล้วกลับมาดูคะแนน',
 start:'ศูนย์ควบคุมถึงนักบิน ภารกิจส่งสัมภาระพร้อมแล้ว ขอให้โชคดี',
 pickup:'ยืนยันการรับแคปซูล บินตามเส้นนำทางสีฟ้าได้เลย',
 return:'ศูนย์ควบคุมถึงนักบิน กลับโลกเพื่อรับแคปซูลใบที่สอง',
 half:'ผ่านครึ่งทางแล้ว ระบบทุกอย่างปกติ',
 approach:'ใกล้ถึงจุดหมาย เข้าวงสีทองแล้วปล่อยสัมภาระ',
 delivered:'ส่งสัมภาระสำเร็จ ทำได้ดีมาก',
 complete:'ภารกิจสำเร็จ ศูนย์ควบคุมขอแสดงความยินดี',
 lowEnergy:'คำเตือน พลังงานเหลือน้อย ประหยัดการเร่งความเร็ว',
 crash:'คำเตือน ยานชนวัตถุ ตรวจสอบระบบ',
 empty:'พลังงานหมด ยานไม่สามารถเดินทางต่อได้',
 idle1:'ศูนย์ควบคุมตรวจสอบ สัญญาณชัดเจน รับทราบ',
 idle2:'ตรวจพบการเปลี่ยนแปลงของวงโคจร ปรับเส้นทางตามเส้นนำทาง',
 idle3:'อุณหภูมิห้องนักบินปกติ ระบบสื่อสารเสถียร',
 idle4:'อย่าลืมรักษาพลังงาน ไม่ต้องเร่งความเร็วตลอดเวลา'
};
export const IDLE=['idle1','idle2','idle3','idle4'];
const PRIORITY={crash:3,empty:3,lowEnergy:2,complete:2,delivered:2};
export class Intercom{
 constructor(audio){this.audio=audio;this.buffers=new Map();this.missing=new Set();this.enabled=localStorage.getItem('scp-voice')!=='off';this.playing=false;this.token=0;this.queue=null;this.idleIn=18;this.seen=new Set();this.lastPhase='';this.noiseBuf=null;this.idleLast=-1}
 setEnabled(v){this.enabled=Boolean(v);localStorage.setItem('scp-voice',v?'on':'off')}
 async load(id){if(this.buffers.has(id))return this.buffers.get(id);if(this.missing.has(id))return null;const ctx=this.audio.context;if(!ctx)return null;try{const r=await fetch(new URL('./assets/audio/voice/'+id+'.mp3',import.meta.url));if(!r.ok)throw 0;const b=await ctx.decodeAudioData(await r.arrayBuffer());this.buffers.set(id,b);return b}catch{this.missing.add(id);return null}}
 click(t,gain=.16,len=.05){const ctx=this.audio.context;if(!this.noiseBuf){const n=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noiseBuf=n}const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=this.noiseBuf;f.type='bandpass';f.frequency.value=1800;f.Q.value=.8;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(this.audio.sfxGain);s.start(t,Math.random()*.5,len+.02)}
 async say(id,force=false,done=null){if(!this.enabled||this.audio.muted)return false;const ctx=this.audio.unlock();if(!ctx)return false;if(this.playing){const p=PRIORITY[id]||0;if(p>(this.queue?PRIORITY[this.queue]||0:-1)&&p>0)this.queue=id;return false}this.playing=true;const my=++this.token,buf=await this.load(id);if(my!==this.token)return false;if(!buf){this.playing=false;return false}
  const t=ctx.currentTime+.05,hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),drive=ctx.createWaveShaper(),gain=ctx.createGain(),src=ctx.createBufferSource();hp.type='highpass';hp.frequency.value=380;lp.type='lowpass';lp.frequency.value=3200;const curve=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;curve[i]=Math.tanh(x*2.2)}drive.curve=curve;gain.gain.value=.95;src.buffer=buf;src.connect(hp).connect(drive).connect(lp).connect(gain).connect(this.audio.sfxGain);
  this.click(t,.18,.06);const start=t+.14,end=start+buf.duration;
  const hiss=ctx.createBufferSource(),hf=ctx.createBiquadFilter(),hg=ctx.createGain();hiss.buffer=this.noiseBuf;hiss.loop=true;hf.type='bandpass';hf.frequency.value=2600;hf.Q.value=.6;hg.gain.value=.012;hiss.connect(hf).connect(hg).connect(this.audio.sfxGain);hiss.start(start-.05);hiss.stop(end+.05);
  this.cur=src;src.start(start);this.click(end+.03,.14,.05);
  src.onended=()=>{if(my!==this.token)return;this.playing=false;this.cur=null;[src,hp,lp,drive,gain,hiss,hf,hg].forEach(n=>{try{n.disconnect()}catch{}});const q=this.queue;this.queue=null;if(done)done();else if(q)setTimeout(()=>this.say(q),350)};return true}
 async speak(id,done){this.stop();const ok=await this.say(id,true,done);if(!ok&&!this.playing)done()}
 stop(){this.queue=null;this.token++;this.playing=false;try{this.cur?.stop()}catch{}this.cur=null}
 once(id,key=id){if(this.seen.has(key))return;this.seen.add(key);this.say(id)}
 reset(){this.seen.clear();this.idleIn=20;this.lastPhase='';this.queue=null}
 event(name){const map={pickup:'pickup',delivered:'delivered',launch:'return',crash:'crash',empty:'empty',complete:'complete'};if(map[name])this.say(map[name])}
 tick(dt,d){if(!d.course||!d.armed||d.quiz)return;const ph=d.phase;if(ph!==this.lastPhase){if(this.lastPhase===''&&ph==='countdown')this.reset();if(ph==='countdown')this.once('start');if(ph==='drop')this.once('approach','approach'+d.delivered);this.lastPhase=ph}
  if(d.energyRatio<.25&&['pickup','return','route','drop'].includes(ph))this.once('lowEnergy');
  if(ph==='route'&&d.remainingKm<d.course.km*.5)this.once('half','half'+d.delivered);
  if(['pickup','return','route'].includes(ph)){this.idleIn-=dt;if(this.idleIn<=0){this.idleIn=25+Math.random()*20;if(!this.playing){let i;do{i=Math.floor(Math.random()*IDLE.length)}while(i===this.idleLast&&IDLE.length>1);this.idleLast=i;this.say(IDLE[i])}}}}
}
