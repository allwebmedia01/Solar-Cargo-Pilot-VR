import * as T from 'three';
import {Mission,STATIONS,routeTimes} from './mission.js';
import {Flight} from './flight.js';
import {Delivery,COURSES} from './delivery.js?v=10';
import {DeliveryScene} from './delivery-scene.js?v=10';
import {SolarWorld} from './solar-world.js?v=09';
import {Navigation,approachPose} from './navigation.js';
import {makeStation} from './station.js';
import {HUD,hudScale} from './hud.js';
import {CABINS,DEFAULT_CABIN,createCabin} from './cabin.js?v=07';
const $=id=>document.getElementById(id), mission=new Mission(), flight=new Flight(), nav=new Navigation(), delivery=new Delivery();
let solarOverview=null,solarTime=0;let deliveryScene=null,deliveryStatus=null,deliveryAssist=false,deliveryReady=false,deliveryHudAt=0,deliveryRadar=null;
const keys=new Set();let lastFrame=0,lastFlightUpdate=-1,flightHUD=null;const controllers=[];let muted=false,audio=null,freeStation='earth',radar=null,stationModel=null,scanAt=0,scanId=null,touchInput={x:0,y:0,z:0,throttle:0},travelAssist=true,headSteer=true,showFact=false,cleanView=false,statusMesh=null;const stationKeys=Object.keys(STATIONS);
function cue(type){if(muted)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio??=new A();if(audio.state==='suspended')audio.resume().catch(()=>{});const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;osc.type='sine';osc.frequency.setValueAtTime(type==='wrong'?180:type==='dock'?660:440,t);osc.frequency.exponentialRampToValueAtTime(type==='wrong'?130:type==='dock'?880:560,t+.12);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.035,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.19)}catch{}}
function announce(type,detail={}){window.dispatchEvent(new CustomEvent('solar-cargo-voice',{detail:{type,...detail}}))}
$('hudToggle').onclick=()=>{cleanView=!cleanView;updateHUDToggle();refresh()};
function updateHUDToggle(){$('hudToggle').textContent=cleanView?'แสดง HUD':'มุมมองโล่ง'}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'เปิดเสียง':'ปิดเสียง';if(!muted)cue('ok')};
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');renderer.xr.setFramebufferScaleFactor(1);$('space').append(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,innerWidth/innerHeight,.04,10000),rig=new T.Group();scene.add(rig);rig.add(camera);camera.position.set(0,0,0);
const loader=new T.TextureLoader(),textures={};function tex(n){if(!textures[n]){const t=loader.load('assets/'+n);t.colorSpace=T.SRGBColorSpace;textures[n]=t}return textures[n]}
const bg=tex('NASA-DeepStarMap-4k.jpg');bg.mapping=T.EquirectangularReflectionMapping;scene.background=bg;scene.add(new T.HemisphereLight(0xa9d4ff,0x15202a,1.05));const sun=new T.DirectionalLight(0xffe5c7,2.4);sun.position.set(-8,6,3);scene.add(sun);
const cockpit=new T.Group(),world=new T.Group(),ui=new T.Group(),cargo=new T.Group();scene.add(world);rig.add(cockpit,ui,cargo);
const metal=new T.MeshStandardMaterial({color:0x1a293a,metalness:.65,roughness:.42}),trim=new T.MeshStandardMaterial({color:0x456279,metalness:.5,roughness:.35}),glow=new T.MeshBasicMaterial({color:0x58d7fa});
function box(parent,x,y,z,w,h,d,mat){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);parent.add(o);return o}
box(cockpit,0,-.81,-1.4,3.3,.26,1.25,metal);box(cockpit,0,-.64,-1.95,2.9,.12,.31,trim);box(cockpit,0,-.58,-1.78,2.64,.018,.025,glow);box(cockpit,0,1.45,-1.83,3.3,.18,.22,metal);for(const sign of [-1,1]){const p=box(cockpit,sign*1.56,.37,-1.75,.17,2.25,.22,metal);p.rotation.z=sign*.16;box(cockpit,sign*1.2,-.55,-1.4,.44,.14,.5,trim);box(cockpit,sign*1.2,-.47,-1.4,.24,.025,.32,glow)}
/* 360 fallback room: fixed to ship, never parented to camera. */
box(cockpit,0,-1.14,0,4.5,.18,5.2,metal);box(cockpit,0,1.73,0,4.5,.2,5.2,metal);
box(cockpit,0,.25,2.5,4.5,2.8,.18,metal);box(cockpit,0,.25,2.38,1.25,2.0,.08,trim);
for(const sign of [-1,1]){
 box(cockpit,sign*2.17,.25,0,.15,2.8,5.2,metal);
 for(let z=-.5;z<2;z+=.7){box(cockpit,sign*2.06,.35,z,.08,.75,.52,trim);box(cockpit,sign*2.0,.66,z,.025,.025,.43,glow)}
 box(cockpit,sign*1.5,1.59,0,.04,.025,4.6,glow);
 box(cockpit,sign*1.54,-.98,0,.04,.025,4.6,glow);
}
const cabin=createCabin(rig,cockpit,(i,state)=>{if($('cabin'))$('cabin').value=String(i);if($('cabinStatus'))$('cabinStatus').textContent=state==='ready'?CABINS[i]:state==='3d'?'ห้องนักบิน 3D':state==='missing'?'ห้องนักบิน 3D สำรอง':'กำลังโหลดห้อง…';});
$('cabin').onchange=e=>{cabin.show(Number(e.target.value));e.target.blur()};$('cabin3d').onclick=()=>cabin.show3D();$('cabinFiles').onchange=e=>cabin.importFiles(e.target.files);
$('recenter').onclick=()=>{nav.setOrientation(0,0);applyOrientation();if(!['travel','delivery','free'].includes(mission.phase))homePose()};
$('headSteer').onclick=()=>{headSteer=!headSteer;updateHeadSteerLabel()};
function updateHeadSteerLabel(){$('headSteer').textContent=headSteer?'VR หันศีรษะ: เปิด':'VR หันศีรษะ: ปิด'}
const sphere=new T.SphereGeometry(1,48,32);let planet=null,ring=null;const pickables=[];let hint='',lastSecond=-1,activeStation=null;let beacon=null;
function disposeObject(root){const geos=new Set(),mats=new Set();root.traverse(o=>{if(o.geometry&&o.geometry!==sphere)geos.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat)mats.add(mat)});for(const geo of geos)geo.dispose();for(const mat of mats){if(mat.map?.isCanvasTexture)mat.map.dispose();mat.dispose()}}
function clear(g){for(const child of [...g.children]){g.remove(child);disposeObject(child)}}
function panel(parent,{x=0,y=0,z=-2.5,w=1,h=.25,title='',sub='',color='#7be1ff',action=null,compact=false}){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const ctx=c.getContext('2d');const W=c.width,H=c.height;ctx.fillStyle=compact?(action?'rgba(7,20,36,.86)':'rgba(7,20,36,.65)'):'rgba(7,20,36,.94)';ctx.strokeStyle=action?'#6cb9d1':'#304e64';ctx.lineWidth=compact?3:5;ctx.beginPath();ctx.roundRect(4,4,W-8,H-8,18);ctx.fill();ctx.stroke();ctx.fillStyle=color;ctx.fillRect(18,18,5,H-36);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.min(compact?102:76,H*(sub?.37:.54))+'px Sarabun, sans-serif';ctx.fillText(title,W/2,sub?H*.36:H*.5,W-70);if(sub){ctx.fillStyle='#c3d7e6';ctx.font=Math.min(compact?78:40,H*.28)+'px Sarabun, sans-serif';ctx.fillText(sub,W/2,H*.72,W-70)}const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:!compact,toneMapped:false}));mesh.position.set(x,y,z);mesh.renderOrder=compact?12:0;mesh.userData={owned:true,action};parent.add(mesh);if(action)pickables.push(mesh);return mesh}
function dash(slot,opts={}){return panel(ui,{...HUD[slot],compact:true,...opts})}
function stationInfo(id){if(cleanView)return;const s=STATIONS[id];dash('station',{title:s.name+' / '+s.en});dash('info',{title:showFact?'ซ่อนข้อมูลดาว':'ข้อมูลดาว',action:()=>{showFact=!showFact;refresh()}});if(showFact)dash('station',{y:-.31,h:.22,title:s.fact,color:'#c3d7e6'})}
function setWorld(id){if(solarOverview){solarOverview.dispose();solarOverview=null}if(activeStation===id)return;activeStation=id;clear(world);planet=null;ring=null;beacon=null;stationModel=null;const s=STATIONS[id]||STATIONS.earth;if(id==='belt'){const g=new T.IcosahedronGeometry(1,1),m=new T.MeshStandardMaterial({color:0x83786e,roughness:1});for(let i=0;i<32;i++){const a=i*2.39996,r=2.5+(i%6)*.72,o=new T.Mesh(g,m);o.position.set(Math.cos(a)*r+6,Math.sin(a)*r*.46+4,-32-(i%5)*3);o.scale.setScalar(.14+(i%5)*.12);o.rotation.set(i*.7,i*.3,0);world.add(o)}}else{planet=new T.Mesh(sphere,new T.MeshStandardMaterial({map:tex('2k_'+s.tex+'.jpg'),roughness:1}));planet.scale.setScalar(s.size);planet.position.set(-7,5.5,-36);planet.rotation.z=id==='uranus'?1.71:.18;world.add(planet);if(id==='saturn'){const g=new T.RingGeometry(s.size*1.32,s.size*2.22,96);const pos=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<pos.count;i++){const r=Math.hypot(pos.getX(i),pos.getY(i));uv.setXY(i,(r-s.size*1.32)/(s.size*.9),.5)}ring=new T.Mesh(g,new T.MeshBasicMaterial({map:tex('2k_saturn_ring_alpha.png'),transparent:true,side:T.DoubleSide,depthWrite:false}));ring.position.copy(planet.position);ring.rotation.x=-1.13;ring.rotation.z=.18;world.add(ring)}}const sol=new T.Mesh(sphere,new T.MeshBasicMaterial({map:tex('2k_sun.jpg')}));sol.position.set(-22,12,-90);sol.scale.setScalar(2.8);world.add(sol);
 stationModel=makeStation(id,s.color);stationModel.position.set(0,.12,-22);world.add(stationModel);
 beacon=new T.Group();beacon.position.set(0,.12,-21.7);const rim=new T.Mesh(new T.TorusGeometry(.78,.035,8,48),new T.MeshBasicMaterial({color:0x69e5ff}));beacon.add(rim);const inner=new T.Mesh(new T.TorusGeometry(.56,.012,6,40),new T.MeshBasicMaterial({color:0x8fdcff,transparent:true,opacity:.65}));beacon.add(inner);for(const sign of [-1,1]){box(beacon,sign*.92,0,0,.22,.065,.065,new T.MeshBasicMaterial({color:0x73ddff}));box(beacon,0,sign*.92,0,.065,.22,.065,new T.MeshBasicMaterial({color:0x73ddff}))}beacon.visible=false;world.add(beacon)}
function capsule(c,index){const {x,y,z}=index?HUD.cargoRight:HUD.cargoLeft;const group=new T.Group();group.position.set(x,y,z);const body=new T.Mesh(new T.CapsuleGeometry(.09,.16,5,12),new T.MeshStandardMaterial({color:0xc6d7e2,metalness:.55,roughness:.27,depthTest:false}));body.renderOrder=10;body.rotation.z=Math.PI/2;group.add(body);const band=new T.Mesh(new T.CylinderGeometry(.095,.095,.06,16),new T.MeshBasicMaterial({color:STATIONS[c.dest].color,depthTest:false}));band.renderOrder=11;band.rotation.z=Math.PI/2;group.add(band);const hit=box(group,0,0,0,.40,.32,.35,new T.MeshBasicMaterial({visible:false}));hit.userData.action=()=>{if(mission.collect(c.id)){cue('ok');hint='สแกนสัมภาระ';announce('collect',{destination:c.dest});refresh()}};pickables.push(hit,body);body.userData.action=hit.userData.action;cargo.add(group);panel(cargo,{x,y:y-.19,z,w:.71,h:.17,title:c.label,sub:'กดเก็บ',compact:true,action:hit.userData.action})}
function refresh(){
 pickables.length=0;clear(ui);clear(cargo);const phase=mission.phase;
 flightHUD=null;radar=null;statusMesh=null;lastSecond=-1;
 const scale=renderer.xr.isPresenting?1:hudScale(innerWidth/innerHeight);ui.scale.x=scale;cargo.scale.x=scale;
 if(phase==='free'||phase==='menu'){if(!solarOverview){clear(world);planet=null;ring=null;beacon=null;activeStation=null;solarOverview=new SolarWorld(scene,tex);solarOverview.update(solarTime,rig.position)}}else if(phase!=='delivery')setWorld((phase==='travel'?mission.next:mission.current)||'earth');
 if(beacon)beacon.visible=phase==='travel';
 $('flightControls').hidden=cleanView||!['free','travel','station','delivery'].includes(phase)||phase==='delivery'&&['releasing','result'].includes(delivery.phase);
 $('levelMenu').hidden=phase!=='menu'||renderer.xr.isPresenting;$('missionStart').hidden=phase!=='menu';document.body.classList.toggle('playing',phase==='delivery');
 $('controlMode').textContent=phase==='delivery'?'ความเร็วยาน':phase==='travel'?'บังคับยาน / ความเร็ว':'เคลื่อนที่อิสระ';
 if(phase==='delivery'){deliveryDashboard();return}
 if(phase==='menu'){
  if(renderer.xr.isPresenting){dash('station',{title:'SOLAR CARGO'});dash('action',{title:'EASY · ดวงจันทร์',action:()=>startDelivery('moon')});dash('action2',{title:'NORMAL · ดาวอังคาร',action:()=>startDelivery('mars')});dash('action3',{title:'HARD · ดาวเสาร์',action:()=>startDelivery('saturn')})}return;
 }
 if(phase==='free'){
  stationInfo(freeStation);
  dash('action',{title:'จุดถัดไป',action:()=>changeFree(1)});
  dash('action2',{title:'จุดก่อนหน้า',action:()=>changeFree(-1)});
  dash('action3',{title:'กลับเมนู',action:reset});
  if(!cleanView&&!showFact)makeRadar();return;
 }
 if(phase==='result'){
  dash('station',{title:mission.outcome==='complete'?'ภารกิจสำเร็จ':'หมดเวลา'});
  dash('status',{title:mission.delivered+' / '+mission.targetTotal+' แคปซูล'});
  dash('action',{title:mission.score+' คะแนน'});
  dash('action2',{title:'ผู้เล่นคนถัดไป',action:reset});return;
 }
 if(phase==='travel'){
  if(!cleanView){dash('station',{title:'จุดหมาย: '+STATIONS[mission.next].name});makeRadar();updateFlightHUD()}
  dash('action',{title:flight.assist?'ช่วยบิน: เปิด':'ช่วยบิน: ปิด',action:()=>{flight.setAssist(!flight.assist);travelAssist=flight.assist;refresh()}});
  dash('action2',{title:'จัดแนว · ลดความเร็ว',color:'#b6dbe8'});
  return;
 }
 // Only essential gameplay actions occupy the side of the cockpit.
 stationInfo(mission.current);
 if(!cleanView)statusMesh=dash('status',{title:statusLine()});
 if(mission.held){
  if(!mission.held.scanned){dash('action',{title:scanAt?'กำลังสแกน…':'สแกนสัมภาระ',action:scanAt?null:()=>{scanId=mission.held.id;scanAt=performance.now()+650;cue('ok');refresh()}});return}
  dash('flight',{title:'ส่ง: '+STATIONS[mission.held.dest].name});
  const opts=[mission.next,'earth'];if(opts[0]===opts[1])opts[1]='mars';if(mission.i%2)opts.reverse();
  opts.forEach((d,i)=>dash(i?'action2':'action',{title:STATIONS[d].name,color:'#'+STATIONS[d].color.toString(16).padStart(6,'0'),action:()=>{const ok=mission.sort(d);hint=ok?'จัดเก็บสำเร็จ':'ลองอีกครั้ง';cue(ok?'ok':'wrong');refresh()}}));
  if(hint==='ลองอีกครั้ง')dash('action3',{title:hint,color:'#ffc28b'});
 }else if(mission.pending.length){
  mission.pending.forEach(c=>capsule(c,c.id.endsWith('b')?1:0));
  dash('action2',{title:'เลือกสัมภาระ'});
 }else{
  dash('action',{title:'ออกเดินทาง',sub:STATIONS[mission.next].name,action:()=>{if(mission.travel()){flight.start(mission.i);flight.setAssist(travelAssist);nav.setOrientation(0,0);applyOrientation();applyApproach();hint='';showFact=false;cue('ok');announce('departure',{destination:mission.next});refresh()}}});
 }
}
function endDelivery(){if(deliveryScene){deliveryScene.dispose();deliveryScene=null}delivery.reset();activeStation=null;deliveryStatus=null;deliveryRadar=null;deliveryAssist=false}
function startDelivery(id){if(solarOverview){solarOverview.dispose();solarOverview=null}endDelivery();mission.reset();mission.phase='delivery';flight.reset();homePose();clear(world);planet=null;ring=null;beacon=null;activeStation=null;delivery.start(id);deliveryAssist=delivery.course.assist;nav.setCourse(Math.abs(delivery.course.planet[2])+30,delivery.course.speed);$('speed').max='14';$('speed').value=String(delivery.course.speed);$('settingsPanel').hidden=true;deliveryScene=new DeliveryScene(scene,delivery,STATIONS,tex);deliveryReady=false;deliveryHudAt=0;cue('ok');announce('launch',{source:'earth',destination:id});refresh()}
function releaseDelivery(){if(delivery.release()){cue('dock');announce('release',{destination:delivery.id});refresh();return true}return false}
function deliveryDashboard(){deliveryStatus=null;deliveryRadar=null;const d=delivery;if(d.phase==='result'){dash('station',{title:d.result==='complete'?'★'.repeat(d.stars)+' ส่งสำเร็จ':d.result==='crash'?'ยานเสียหาย':'หมดเวลา'});dash('status',{title:d.score+' คะแนน'});dash('action',{title:'เล่นอีกครั้ง',action:()=>startDelivery(d.id)});dash('action2',{title:'เลือกระดับ',action:reset});return}if(!cleanView){deliveryStatus=dash('status',{title:deliveryLine()});if(d.target){makeRadar();deliveryRadar=radar;paintDeliveryRadar()}}if(d.phase==='drop'){dash('action',{title:d.ready?'ปล่อยสัมภาระ':'เข้าวงสีทอง',action:d.ready?releaseDelivery:null})}else if(d.phase==='pickup'){dash('action',{title:'รับแคปซูล'})}else if(d.phase==='releasing'){dash('action',{title:'กำลังส่ง…'})}}
function deliveryLine(){const d=delivery,sec=d.remaining;return (d.course.level===1?'':'♥'.repeat(d.hull)+' · ')+d.index+'/'+d.course.points.length+' · ★ '+d.score+(d.course.level===3?' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'')+(d.shield?' · ◈':'')+(d.boost?' · »':'')}
const targetVec=new T.Vector3(),targetQuat=new T.Quaternion();
function paintDeliveryRadar(){if(!deliveryRadar||!delivery.target)return;const ctx=deliveryRadar.userData.canvas.getContext('2d');ctx.clearRect(0,0,256,256);ctx.fillStyle='rgba(5,17,30,.78)';ctx.beginPath();ctx.arc(128,128,120,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#355b72';ctx.lineWidth=2;for(const r of [42,84,116]){ctx.beginPath();ctx.arc(128,128,r,0,Math.PI*2);ctx.stroke()}targetVec.set(...delivery.target).sub(rig.position).applyQuaternion(targetQuat.copy(rig.quaternion).invert());const dist=targetVec.length();const dx=T.MathUtils.clamp(targetVec.x/Math.max(1,Math.abs(targetVec.z))*100,-95,95),dy=T.MathUtils.clamp(-targetVec.y/Math.max(1,Math.abs(targetVec.z))*100,-95,95);ctx.fillStyle=targetVec.z>0?'#ffb46b':'#72ffbd';ctx.beginPath();ctx.arc(128+dx,128+dy,10,0,Math.PI*2);ctx.fill();ctx.font='bold 24px Sarabun';ctx.textAlign='center';ctx.fillText(targetVec.z>0?'↶':Math.round(dist)+' m',128,223);deliveryRadar.material.map.needsUpdate=true}
function statusLine(){const sec=mission.remaining();return 'จุด '+(mission.i+1)+'/'+mission.route.length+'  ·  '+mission.delivered+'/'+mission.targetTotal+' กล่อง  ·  '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function makeRadar(){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;radar=new T.Mesh(new T.PlaneGeometry(HUD.radar.w,HUD.radar.h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false}));radar.position.set(HUD.radar.x,HUD.radar.y,HUD.radar.z);radar.renderOrder=12;radar.userData.canvas=canvas;ui.add(radar);paintRadar()}
function paintRadar(){if(!radar)return;const ctx=radar.userData.canvas.getContext('2d');ctx.clearRect(0,0,256,256);ctx.fillStyle='rgba(5,17,30,.86)';ctx.beginPath();ctx.arc(128,128,120,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#355b72';ctx.lineWidth=2;for(const r of [40,80,117]){ctx.beginPath();ctx.arc(128,128,r,0,Math.PI*2);ctx.stroke()}ctx.beginPath();ctx.moveTo(12,128);ctx.lineTo(244,128);ctx.moveTo(128,12);ctx.lineTo(128,244);ctx.stroke();const tx=mission.phase==='travel'?flight.x*100:-nav.x*8,ty=mission.phase==='travel'?-flight.y*100:nav.y*12;ctx.fillStyle='#7be1ff';ctx.beginPath();ctx.arc(128+T.MathUtils.clamp(tx,-100,100),128+T.MathUtils.clamp(ty,-100,100),9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d8f5ff';ctx.beginPath();ctx.moveTo(128,116);ctx.lineTo(119,138);ctx.lineTo(137,138);ctx.closePath();ctx.fill();radar.material.map.needsUpdate=true}
function applyOrientation(){rig.rotation.set(nav.pitch,nav.yaw,0,'YXZ')}
function homePose(){nav.reset();rig.position.set(0,0,0);applyOrientation();$('speed').max='3.2';$('speed').value='1.6'}
function applyApproach(){const p=approachPose(flight);rig.position.set(p.x,p.y,p.z)}
const exploreIds=stationKeys.filter(id=>id!=='belt');
function changeFree(n){showFact=false;freeStation=exploreIds[(exploreIds.indexOf(freeStation)+n+exploreIds.length)%exploreIds.length];refresh();const target=solarOverview?.position(freeStation);if(target){nav.x=target.x;nav.y=target.y+3;nav.z=target.z+12;nav.setOrientation(0,0);applyOrientation();rig.position.set(nav.x,nav.y,nav.z)}announce('arrival',{station:freeStation})}
function startFree(){endDelivery();showFact=false;scanAt=0;scanId=null;mission.reset();mission.phase='free';flight.reset();freeStation='earth';homePose();nav.setCourse(1500,10);nav.bounds.x=[-1500,1500];nav.bounds.y=[-600,600];nav.bounds.z=[-1500,1500];$('speed').max='14';$('speed').value='10';hint='';refresh();announce('start',{route:'free',station:'earth'})}
function updateFlightHUD(){if(flightHUD){ui.remove(flightHUD);disposeObject(flightHUD);flightHUD=null}if(cleanView)return;flightHUD=dash('flight',{title:flight.percent+'% · เร็ว '+Math.round(flight.speed*100)+'%',sub:!nav.facingDock?'หันเข้าหาสถานี':flight.aligned?(flight.speed>.8?'ลดความเร็ว':'แนวถูกต้อง'):flight.assist?'กำลังปรับแนว':'ปรับแนว'});}
function start(r){showFact=false;flight.reset();homePose();scanAt=0;scanId=null;travelAssist=true;mission.start(r);hint='';cue('ok');announce('start',{route:r,station:mission.current});refresh()}function reset(){endDelivery();showFact=false;cleanView=false;updateHUDToggle();flight.reset();mission.reset();homePose();scanAt=0;scanId=null;travelAssist=true;keys.clear();touchInput={x:0,y:0,z:0,throttle:0};hint='';headSteer=true;updateHeadSteerLabel();camera.rotation.set(0,0,0);announce('reset');refresh()}$('reset').onclick=reset;
const ray=new T.Raycaster(),rot=new T.Matrix4();function select(ray){scene.updateMatrixWorld(true);const h=ray.intersectObjects(pickables,false).find(h=>h.object.userData.action);if(h){h.object.userData.action();return true}return false}
for(let i=0;i<2;i++){const c=renderer.xr.getController(i);rig.add(c);controllers.push(c);c.addEventListener('connected',e=>{c.userData.input=e.data});c.addEventListener('disconnected',()=>{c.userData.input=null});const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-5)]),new T.LineBasicMaterial({color:0x65d7ff,transparent:true,opacity:.85}));c.add(line);c.addEventListener('select',()=>{scene.updateMatrixWorld(true);rot.identity().extractRotation(c.matrixWorld);ray.ray.origin.setFromMatrixPosition(c.matrixWorld);ray.ray.direction.set(0,0,-1).applyMatrix4(rot);if(!select(ray)&&mission.phase==='delivery')releaseDelivery()})}
let down=null;const headQ=new T.Quaternion(),rigQ=new T.Quaternion(),headEuler=new T.Euler(0,0,0,'YXZ');
const flightKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','Space','ShiftLeft','ShiftRight'];addEventListener('keydown',e=>{if((e.target instanceof HTMLInputElement&&e.target.type!=='range')||e.target instanceof HTMLSelectElement)return;if(flightKeys.includes(e.code)){e.preventDefault();keys.add(e.code)}if(e.repeat)return;if(e.code==='KeyC')cabin.next();if(e.code==='KeyH'){cleanView=!cleanView;updateHUDToggle();refresh()}if(e.code==='KeyF'&&mission.phase==='travel'){flight.setAssist(!flight.assist);travelAssist=flight.assist;refresh()}if(e.code==='KeyR'&&mission.phase==='delivery'){nav.setOrientation(0,0);applyOrientation()}else if(e.code==='KeyR'&&mission.phase==='free'){nav.setOrientation(0,0);applyOrientation()}else if(e.code==='KeyR'&&mission.phase!=='travel')homePose();if(e.code==='KeyF'&&mission.phase==='delivery'){deliveryAssist=!deliveryAssist;refresh()}if(mission.phase==='delivery'&&(e.code==='Enter'||(e.code==='Space'&&delivery.ready))){if(releaseDelivery()){keys.delete('Space');e.preventDefault()}}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const axis=(pos,neg)=>Number(pos.some(k=>keys.has(k)))-Number(neg.some(k=>keys.has(k)));
function flightInput(){
 const travel=mission.phase==='travel';
 let x=axis(['ArrowRight','KeyD'],['ArrowLeft','KeyA'])+touchInput.x,
 y=(travel?axis(['ArrowUp','KeyE'],['ArrowDown','KeyQ']):axis(['KeyE','Space'],['KeyQ','ShiftLeft','ShiftRight']))+touchInput.y,
 z=axis(['KeyW','ArrowUp'],['KeyS','ArrowDown'])+touchInput.z,
 throttle=axis(['KeyW'],['KeyS'])+touchInput.throttle,turnX=0,turnY=0;
 for(const c of controllers){const src=c.userData.input,a=src?.gamepad?.axes;if(!a)continue;const ax=a.length>=4?a[2]:a[0],ay=a.length>=4?a[3]:a[1],dead=v=>Math.abs(v||0)>.18?v:0;if(src.handedness==='right'){turnX-=dead(ax);turnY-=dead(ay);if(travel)throttle+=Number(!!src.gamepad.buttons[4]?.pressed)-Number(!!src.gamepad.buttons[5]?.pressed)}else{x+=dead(ax);if(travel)y-=dead(ay);else z-=dead(ay)}}
 const clip=v=>T.MathUtils.clamp(v,-1,1);return{x:clip(x),y:clip(y),z:clip(z),throttle:clip(throttle),turnX:clip(turnX),turnY:clip(turnY)}
}
$('speed').oninput=e=>nav.setSpeed(Number(e.target.value));$('speed').onchange=e=>e.target.blur();
$('free').onclick=startFree;$('missionStart').onclick=()=>{$('missionStart').blur();startDelivery('moon')};for(const el of document.querySelectorAll('[data-level]'))el.onclick=()=>{el.blur();startDelivery(el.dataset.level)};$('settingsToggle').onclick=()=>{$('settingsPanel').hidden=!$('settingsPanel').hidden};
for(const el of document.querySelectorAll('[data-axis]')){const axis=el.dataset.axis,v=Number(el.dataset.value);let p=null;el.addEventListener('pointerdown',e=>{e.preventDefault();p=e.pointerId;el.setPointerCapture(p);touchInput[axis]=v;if(axis==='z')touchInput.throttle=v});const clear=()=>{p=null;touchInput[axis]=0;if(axis==='z')touchInput.throttle=0};el.addEventListener('pointerup',clear);el.addEventListener('pointercancel',clear);el.addEventListener('lostpointercapture',clear)}
;renderer.domElement.addEventListener('pointerdown',e=>{document.activeElement?.blur?.();down={x:e.clientX,y:e.clientY,yaw:nav.yaw,pitch:nav.pitch};renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(!down||renderer.xr.isPresenting)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)<7)return;nav.setOrientation(down.yaw-dx*.004,down.pitch-dy*.004);if(mission.phase==='delivery')deliveryAssist=false;applyOrientation();if(mission.phase==='travel'&&flight.assist){flight.setAssist(false);travelAssist=false;refresh()}});renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(moved<7){scene.updateMatrixWorld(true);ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);select(ray)}});renderer.domElement.addEventListener('pointercancel',()=>down=null);
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(navigator.xr){navigator.xr.isSessionSupported('immersive-vr').then(ok=>{$('vr').disabled=!ok;$('vr').textContent=ok?'เข้า VR':'VR ไม่พร้อม'}).catch(()=>{$('vr').textContent='VR ไม่พร้อม'});$('vr').onclick=async()=>{try{camera.rotation.set(0,0,0);const session=await navigator.xr.requestSession('immersive-vr');await renderer.xr.setSession(session);refresh();session.addEventListener('end',()=>{$('vr').textContent='เข้า VR';refresh()})}catch(e){$('vr').textContent='เปิด VR ไม่สำเร็จ'}}}else $('vr').textContent='ใช้ HTTPS / Quest Browser';
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);ui.scale.x=cargo.scale.x=renderer.xr.isPresenting?1:hudScale(innerWidth/innerHeight)});await Promise.allSettled([document.fonts.load('700 40px Sarabun'),document.fonts.load('40px Sarabun')]);refresh();cabin.show(DEFAULT_CABIN);
if(['localhost','127.0.0.1'].includes(location.hostname)){Object.defineProperty(window,'cargoPreviewState',{get:()=>({phase:delivery.phase,position:[nav.x,nav.y,nav.z],time:delivery.time,index:delivery.index,ready:delivery.ready,assist:deliveryAssist,keys:[...keys],speed:nav.speed,result:delivery.result})})}
renderer.setAnimationLoop(t=>{
 const dt=lastFrame?Math.min(.1,Math.max(0,(t-lastFrame)/1000)):0;lastFrame=t;
 if(mission.tick()){flight.reset();homePose();scanAt=0;scanId=null;announce('timeout');refresh()}
 if(scanAt&&t>=scanAt){const id=scanId;scanAt=0;scanId=null;if(mission.scan(id)){cue('ok');announce('scan',{destination:mission.held.dest});refresh()}}
 if(['menu','free','station','delivery'].includes(mission.phase)&&!(mission.phase==='delivery'&&['releasing','result'].includes(delivery.phase))){const input=flightInput();let turnX=input.turnX,turnY=input.turnY;if(renderer.xr.isPresenting&&headSteer&&Math.abs(input.z)>.25&&Math.abs(turnX)+Math.abs(turnY)<.1){rig.updateMatrixWorld(true);rig.getWorldQuaternion(rigQ);renderer.xr.getCamera().getWorldQuaternion(headQ);headEuler.setFromQuaternion(rigQ.invert().multiply(headQ),'YXZ');const dead=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.16);turnX=T.MathUtils.clamp(dead(headEuler.y)*.8,-.65,.65);turnY=T.MathUtils.clamp(dead(headEuler.x)*.8,-.5,.5)}if(mission.phase==='delivery'&&deliveryAssist&&delivery.target&&Math.abs(input.turnX)+Math.abs(input.turnY)<.15){const p=delivery.target,dx=p[0]-nav.x,dy=p[1]-nav.y,dz=p[2]-nav.z;const wantYaw=Math.atan2(-dx,-dz),wantPitch=Math.atan2(dy,Math.hypot(dx,dz));const delta=Math.atan2(Math.sin(wantYaw-nav.yaw),Math.cos(wantYaw-nav.yaw));turnX=T.MathUtils.clamp(delta*1.6,-.8,.8);turnY=T.MathUtils.clamp((wantPitch-nav.pitch)*1.6,-.65,.65)}nav.turn(dt,turnX*.85,turnY*.7);applyOrientation();if(mission.phase==='delivery'&&deliveryAssist&&delivery.target){const distance=Math.hypot(delivery.target[0]-nav.x,delivery.target[1]-nav.y,delivery.target[2]-nav.z);if(delivery.ready)input.z=Math.min(0,input.z);else if(input.z>0){const error=Math.abs(Math.atan2(Math.sin(Math.atan2(nav.x-delivery.target[0],nav.z-delivery.target[2])-nav.yaw),Math.cos(Math.atan2(nav.x-delivery.target[0],nav.z-delivery.target[2])-nav.yaw)));input.z*=Math.max(.08,Math.cos(error))*Math.min(1,Math.max(.18,distance/7))}}nav.update(dt,{...input,multiplier:mission.phase==='delivery'?delivery.multiplier:1});rig.position.set(nav.x,nav.y,nav.z)}
 if(mission.phase==='delivery'){
  const events=delivery.update(dt,[nav.x,nav.y,nav.z]);deliveryScene?.update(dt,rig.position);for(const event of events){cue(['hit','crash','timeout'].includes(event)?'wrong':event==='complete'?'dock':'ok');announce(event,{destination:delivery.id,checkpoint:delivery.index})}const ready=delivery.ready;if(events.length||ready!==deliveryReady){deliveryReady=ready;refresh()}else if(t-deliveryHudAt>250){deliveryHudAt=t;if(deliveryStatus&&delivery.phase!=='result'){ui.remove(deliveryStatus);disposeObject(deliveryStatus);deliveryStatus=dash('status',{title:deliveryLine()})}paintDeliveryRadar()}
 }
 if(mission.phase==='travel'){
  const input=flightInput();
  if(flight.assist&&(Math.abs(input.x)>.25||Math.abs(input.y)>.25||Math.abs(input.throttle)>.25||Math.abs(input.turnX)>.25||Math.abs(input.turnY)>.25)){flight.setAssist(false);travelAssist=false;refresh()}
  if(flight.assist){const ease=1-Math.exp(-2.4*dt);nav.setOrientation(nav.yaw*(1-ease),nav.pitch*(1-ease))}else nav.turn(dt,input.turnX*.85,input.turnY*.7);applyOrientation();
  const landed=flight.update(dt,{...input,facing:nav.facingDock});
  applyApproach();
  if(landed){mission.land();nav.x=rig.position.x;nav.y=rig.position.y;nav.z=rig.position.z;cue('dock');hint='';announce('arrival',{station:mission.current});refresh()}
  else if(t-lastFlightUpdate>350){lastFlightUpdate=t;updateFlightHUD();paintRadar()}
 }
 if(mission.phase==='free'&&t-lastFlightUpdate>160){lastFlightUpdate=t;paintRadar()}
 if(solarOverview){solarTime+=dt;solarOverview.update(solarTime,rig.position)}if(planet)planet.rotation.y+=dt*.09;
 const sec=mission.remaining();if(mission.phase==='station'&&sec!==lastSecond){lastSecond=sec;if(statusMesh){ui.remove(statusMesh);disposeObject(statusMesh);statusMesh=dash('status',{title:statusLine()})}}
 renderer.render(scene,camera)
});