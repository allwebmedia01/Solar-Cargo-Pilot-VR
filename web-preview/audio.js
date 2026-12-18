export const MUSIC_TRACKS = [
 {id:'cosmic-drift',title:'Cosmic Drift',artist:'SolarDriftVR',file:'./assets/audio/cosmic-drift.mp3'},
 {id:'interstellar',title:'Interstellar Space Travel',artist:'Lexin Music',file:'./assets/audio/music/interstellar.mp3'},
 {id:'infinite',title:'Infinite Space',artist:'Clavier Music',file:'./assets/audio/music/infinite.mp3'},
 {id:'ambient',title:'Space Cinematic Ambient Music',artist:'ViacheslavStarostin',file:'./assets/audio/music/ambient.mp3'},
 {id:'scifi',title:'Sci-Fi Battle Epic',artist:'Tunetank',file:'./assets/audio/music/scifi.mp3'},
 {id:'space-war',title:'Space-War',artist:'Idan Kupferberg',file:'./assets/audio/music/space-war.mp3'},
 {id:'space-battle',title:'Space Battle',artist:'MintoDog',file:'./assets/audio/music/space-battle.mp3'},
 {id:'aphelion',title:'Aphelion',artist:'Scott Buckley',file:'./assets/audio/music/aphelion.mp3'},
 {id:'titan',title:'Titan',artist:'Scott Buckley',file:'./assets/audio/music/titan.mp3'},
 {id:'climb',title:'The Climb',artist:'Scott Buckley',file:'./assets/audio/music/climb.mp3'}
];

const TRACKS_BY_ID=new Map(MUSIC_TRACKS.map(track=>[track.id,track]));

export class GameAudio{
 constructor(){
  this.context=null;this.master=null;this.musicGain=null;this.sfxGain=null;this.engineGain=null;this.boostGain=null;this.music=null;this.musicSource=null;this.musicFilter=null;this.lastPlayed=new Map();this.muted=false;this.voices=0;this.engineLevel=0;this.boostLevel=0;
  try{this.track=TRACKS_BY_ID.has(localStorage.getItem('solar-cargo-music'))?localStorage.getItem('solar-cargo-music'):'cosmic-drift';this.volumePercent=Math.max(0,Math.min(100,Number(localStorage.getItem('solar-cargo-music-volume')??55)))}catch{this.track='cosmic-drift';this.volumePercent=55}
 }
 unlock(){
  if(!this.context){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;this.context=new C();const ctx=this.context,limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.16;this.master=ctx.createGain();this.master.gain.value=this.muted?0:.72;this.master.connect(limiter).connect(ctx.destination);this.sfxGain=ctx.createGain();this.sfxGain.gain.value=.82;this.sfxGain.connect(this.master);
   this.musicGain=ctx.createGain();this.musicGain.gain.value=this.volumePercent*.004;this.musicFilter=ctx.createBiquadFilter();this.musicFilter.type='lowpass';this.musicFilter.frequency.value=1250;this.musicFilter.Q.value=.55;this.musicFilter.connect(this.musicGain).connect(this.master);this.music=new Audio(new URL(TRACKS_BY_ID.get(this.track).file,import.meta.url));this.music.loop=true;this.music.preload='auto';this.music.playbackRate=.92;this.musicSource=ctx.createMediaElementSource(this.music);this.musicSource.connect(this.musicFilter);
   this.engineGain=ctx.createGain();this.engineGain.gain.value=0;const engineFilter=ctx.createBiquadFilter();engineFilter.type='lowpass';engineFilter.frequency.value=260;engineFilter.connect(this.engineGain).connect(this.sfxGain);this.loopTone(55,'sine',.58,engineFilter);this.loopTone(82.4,'sine',.2,engineFilter);this.loopTone(110,'triangle',.06,engineFilter);
   this.boostGain=ctx.createGain();this.boostGain.gain.value=0;const boostFilter=ctx.createBiquadFilter();boostFilter.type='lowpass';boostFilter.frequency.value=340;boostFilter.connect(this.boostGain).connect(this.sfxGain);this.loopTone(73.4,'sine',.52,boostFilter);this.loopTone(110,'triangle',.14,boostFilter);this.loopTone(146.8,'sine',.04,boostFilter);
  }
  const ctx=this.context;if(ctx.state==='suspended')ctx.resume().catch(()=>{});if(!this.muted&&this.music?.paused)this.music.play().catch(()=>{});return ctx
 }
 setTrack(id){if(!TRACKS_BY_ID.has(id))return;this.track=id;try{localStorage.setItem('solar-cargo-music',id)}catch{}if(!this.music)return;this.music.pause();this.music.src=new URL(TRACKS_BY_ID.get(id).file,import.meta.url).href;this.music.load();this.music.playbackRate=.92;if(!this.muted)this.music.play().catch(()=>{})}
 setMusicVolume(percent){this.volumePercent=Math.max(0,Math.min(100,Number(percent)||0));try{localStorage.setItem('solar-cargo-music-volume',String(this.volumePercent))}catch{}if(this.musicGain&&this.context)this.musicGain.gain.setTargetAtTime(this.volumePercent*.004,this.context.currentTime,.08)}
 loopTone(freq,wave,volume,destination){const osc=this.context.createOscillator(),gain=this.context.createGain();osc.type=wave;osc.frequency.value=freq;gain.gain.value=volume;osc.connect(gain).connect(destination);osc.start()}
 tone(from,to,duration,volume,wave='sine',delay=0){if(this.voices>=8)return;const ctx=this.context,start=ctx.currentTime+delay,osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();osc.type=wave;osc.frequency.setValueAtTime(Math.max(24,from),start);osc.frequency.exponentialRampToValueAtTime(Math.max(24,to),start+duration);filter.type='lowpass';filter.frequency.value=430;filter.Q.value=.7;gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(volume,start+.045);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(filter).connect(gain).connect(this.sfxGain);this.voices++;osc.onended=()=>{this.voices--;osc.disconnect();filter.disconnect();gain.disconnect()};osc.start(start);osc.stop(start+duration+.02)}
 noise(duration,volume){if(this.voices>=8)return;const ctx=this.context,n=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate),data=n.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=n;filter.type='lowpass';filter.frequency.value=170;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.linearRampToValueAtTime(volume,ctx.currentTime+.06);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);source.connect(filter).connect(gain).connect(this.sfxGain);this.voices++;source.onended=()=>{this.voices--;source.disconnect();filter.disconnect();gain.disconnect()};source.start();source.stop(ctx.currentTime+duration+.02)}
 play(id){if(this.muted)return;const now=performance.now(),last=this.lastPlayed.get(id)||0;if(now-last<140)return;this.lastPlayed.set(id,now);const ctx=this.unlock();if(!ctx)return;
  if(id==='pickup'){this.tone(110,164.8,.34,.052);this.tone(55,82.4,.42,.036,'sine',.025)}
  else if(id==='dock'){for(const [f,v] of [[73.4,.035],[110,.03],[146.8,.02]])this.tone(f,f*1.25,.72,v,'sine')}
  else if(id==='wrong'){this.tone(110,65.4,.4,.064,'triangle');this.tone(55,41.2,.48,.034,'sine',.04)}
  else if(id==='crash'){this.tone(65.4,32.7,.82,.12,'sine');this.tone(98,49,.68,.052,'triangle',.035);this.noise(.48,.08)}
  else if(id==='lose'){this.tone(110,49,.95,.075,'sine');this.tone(73.4,36.7,1.15,.043,'triangle',.08)}
 }
 setEngine(level,boost=false){const amount=Math.max(0,Math.min(1,level)),boostAmount=boost?amount:0;if(!this.context&&!amount&&!boostAmount)return;if(Math.abs(amount-this.engineLevel)<.035&&Math.abs(boostAmount-this.boostLevel)<.035)return;const ctx=this.unlock();if(!ctx)return;this.engineLevel=amount;this.boostLevel=boostAmount;this.engineGain.gain.setTargetAtTime(amount*.13,ctx.currentTime,.24);this.boostGain.gain.setTargetAtTime(boostAmount*.09,ctx.currentTime,.2)}
 setMuted(value){this.muted=Boolean(value);if(this.master)this.master.gain.setTargetAtTime(this.muted?0:.72,this.context.currentTime,.1);if(this.muted)this.music?.pause();else this.unlock()}
}
