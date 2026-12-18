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
  this.context=null;this.master=null;this.musicGain=null;this.sfxGain=null;this.engineGain=null;this.boostGain=null;this.music=null;this.musicSource=null;this.musicFilter=null;this.lastPlayed=new Map();this.muted=false;this.voices=0;this.engineLevel=0;this.boostLevel=0;this.beaconCooldown=0;
  try{this.track=TRACKS_BY_ID.has(localStorage.getItem('solar-cargo-music'))?localStorage.getItem('solar-cargo-music'):'cosmic-drift';this.volumePercent=Math.max(0,Math.min(100,Number(localStorage.getItem('solar-cargo-music-volume')??55)))}catch{this.track='cosmic-drift';this.volumePercent=55}
 }
 unlock(){
  if(!this.context){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;this.context=new C();const ctx=this.context,limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.16;this.master=ctx.createGain();this.master.gain.value=this.muted?0:.72;this.master.connect(limiter).connect(ctx.destination);this.sfxGain=ctx.createGain();this.sfxGain.gain.value=.82;this.sfxGain.connect(this.master);
   this.musicGain=ctx.createGain();this.musicGain.gain.value=this.volumePercent*.004;this.musicFilter=ctx.createBiquadFilter();this.musicFilter.type='lowpass';this.musicFilter.frequency.value=1250;this.musicFilter.Q.value=.55;this.musicFilter.connect(this.musicGain).connect(this.master);this.music=new Audio(new URL(TRACKS_BY_ID.get(this.track).file,import.meta.url));this.music.loop=true;this.music.preload='auto';this.music.playbackRate=.92;this.musicSource=ctx.createMediaElementSource(this.music);this.musicSource.connect(this.musicFilter);
   this.engineGain=ctx.createGain();this.engineGain.gain.value=0;this.engineFilter=ctx.createBiquadFilter();this.engineFilter.type='lowpass';this.engineFilter.frequency.value=260;this.engineFilter.connect(this.engineGain).connect(this.sfxGain);this.engineTones=[this.loopTone(46.2,'sine',.68,this.engineFilter),this.loopTone(55,'sine',.48,this.engineFilter),this.loopTone(82.4,'triangle',.16,this.engineFilter)];this.engineNoiseGain=ctx.createGain();this.engineNoiseGain.gain.value=0;const noiseFilter=ctx.createBiquadFilter();noiseFilter.type='lowpass';noiseFilter.frequency.value=155;const noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),noiseData=noiseBuffer.getChannelData(0);for(let i=0;i<noiseData.length;i++)noiseData[i]=(Math.random()*2-1)*.28;const noiseSource=ctx.createBufferSource();noiseSource.buffer=noiseBuffer;noiseSource.loop=true;noiseSource.connect(noiseFilter).connect(this.engineNoiseGain).connect(this.sfxGain);noiseSource.start();
   this.boostGain=ctx.createGain();this.boostGain.gain.value=0;this.boostFilter=ctx.createBiquadFilter();this.boostFilter.type='lowpass';this.boostFilter.frequency.value=340;this.boostFilter.connect(this.boostGain).connect(this.sfxGain);this.boostTones=[this.loopTone(73.4,'sine',.52,this.boostFilter),this.loopTone(110,'triangle',.14,this.boostFilter),this.loopTone(146.8,'sine',.04,this.boostFilter)];
  }
  const ctx=this.context;if(ctx.state==='suspended')ctx.resume().catch(()=>{});if(!this.muted&&this.music?.paused)this.music.play().catch(()=>{});return ctx
 }
 setTrack(id){if(!TRACKS_BY_ID.has(id))return;this.track=id;try{localStorage.setItem('solar-cargo-music',id)}catch{}if(!this.music)return;this.music.pause();this.music.src=new URL(TRACKS_BY_ID.get(id).file,import.meta.url).href;this.music.load();this.music.playbackRate=.92;if(!this.muted)this.music.play().catch(()=>{})}
 setMusicVolume(percent){this.volumePercent=Math.max(0,Math.min(100,Number(percent)||0));try{localStorage.setItem('solar-cargo-music-volume',String(this.volumePercent))}catch{}if(this.musicGain&&this.context)this.musicGain.gain.setTargetAtTime(this.volumePercent*.004,this.context.currentTime,.08)}
 loopTone(freq,wave,volume,destination){const osc=this.context.createOscillator(),gain=this.context.createGain();osc.type=wave;osc.frequency.value=freq;gain.gain.value=volume;osc.connect(gain).connect(destination);osc.start();return osc}
 tone(from,to,duration,volume,wave='sine',delay=0){if(this.voices>=8)return;const ctx=this.context,start=ctx.currentTime+delay,osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();osc.type=wave;osc.frequency.setValueAtTime(Math.max(24,from),start);osc.frequency.exponentialRampToValueAtTime(Math.max(24,to),start+duration);filter.type='lowpass';filter.frequency.value=430;filter.Q.value=.7;gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(volume,start+.045);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(filter).connect(gain).connect(this.sfxGain);this.voices++;osc.onended=()=>{this.voices--;osc.disconnect();filter.disconnect();gain.disconnect()};osc.start(start);osc.stop(start+duration+.02)}
 noise(duration,volume){if(this.voices>=8)return;const ctx=this.context,n=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate),data=n.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=n;filter.type='lowpass';filter.frequency.value=170;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.linearRampToValueAtTime(volume,ctx.currentTime+.06);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);source.connect(filter).connect(gain).connect(this.sfxGain);this.voices++;source.onended=()=>{this.voices--;source.disconnect();filter.disconnect();gain.disconnect()};source.start();source.stop(ctx.currentTime+duration+.02)}
 // Game events use recorded spacecraft foley in ShipSfx. Keep the legacy synth
 // cue entry point silent so pickups and UI never sound like arcade chimes.
 play(_id){}
 // Engine and boost sound come from recorded loops in ShipSfx. The old sine/triangle drone synth is gone (it sounded like a cartoon hum); only unlock the context here.
 setEngine(level,boost=false){if(level>0||boost)this.unlock()}
 updateBeacon(distance,dt){if(!Number.isFinite(distance)||this.muted)return;this.beaconCooldown-=Math.max(0,dt);if(this.beaconCooldown>0)return;this.unlock();if(!this.context)return;const near=Math.exp(-Math.max(0,distance)/90),volume=.005+near*.006;this.tone(65.4+near*8,55,.58,volume,'sine');this.beaconCooldown=Math.min(5.2,Math.max(3.5,3.1+Math.log1p(Math.max(0,distance))*.28))} setMuted(value){this.muted=Boolean(value);if(this.master)this.master.gain.setTargetAtTime(this.muted?0:.72,this.context.currentTime,.1);if(this.muted)this.music?.pause();else this.unlock()}
}
