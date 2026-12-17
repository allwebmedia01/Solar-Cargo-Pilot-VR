export const STATIONS={
earth:{name:'โลก',en:'EARTH',tex:'earth_daymap',fact:'โลกมีน้ำของเหลวบนพื้นผิวและบรรยากาศที่เอื้อต่อชีวิต',cargo:'เสบียงจากโลก',color:0x73baff,size:2.8},
moon:{name:'ดวงจันทร์',en:'MOON',tex:'moon',fact:'พบหลักฐานน้ำแข็งในบริเวณขั้วดวงจันทร์ที่มืดถาวร',cargo:'ตัวอย่างน้ำแข็ง',color:0xc1d4e5,size:1.8},
mercury:{name:'ดาวพุธ',en:'MERCURY',tex:'mercury',fact:'ดาวพุธอยู่ใกล้ดวงอาทิตย์ที่สุดและมีหลุมอุกกาบาตมาก',cargo:'ข้อมูลพื้นผิว',color:0xbab0a0,size:2},
venus:{name:'ดาวศุกร์',en:'VENUS',tex:'venus_atmosphere',fact:'บรรยากาศหนาแน่นทำให้ดาวศุกร์ร้อนที่สุดในระบบสุริยะ',cargo:'ข้อมูลบรรยากาศ',color:0xffcc86,size:2.6},
mars:{name:'ดาวอังคาร',en:'MARS',tex:'mars',fact:'ออกไซด์ของเหล็กทำให้พื้นผิวดาวอังคารมีสีแดง',cargo:'ตัวอย่างหิน',color:0xe98460,size:2.3},
belt:{name:'แถบดาวเคราะห์น้อย',en:'ASTEROID BELT',fact:'แถบหลักอยู่ระหว่างวงโคจรดาวอังคารและดาวพฤหัสบดี',cargo:'ตัวอย่างแร่',color:0xb3a89d,size:2},
jupiter:{name:'ดาวพฤหัสบดี',en:'JUPITER',tex:'jupiter',fact:'ดาวเคราะห์ใหญ่ที่สุด เป็นดาวยักษ์แก๊ส ไม่มีพื้นผิวแข็งแบบโลก',cargo:'ข้อมูลพายุ',color:0xefb98a,size:4.1},
saturn:{name:'ดาวเสาร์',en:'SATURN',tex:'saturn',fact:'วงแหวนมีอนุภาคน้ำแข็งและหินจำนวนมาก',cargo:'ตัวอย่างวงแหวน',color:0xf3db9d,size:3},
uranus:{name:'ดาวยูเรนัส',en:'URANUS',tex:'uranus',fact:'แกนหมุนเอียงประมาณ 98 องศา',cargo:'ข้อมูลสนามแม่เหล็ก',color:0x87dce6,size:2.6},
neptune:{name:'ดาวเนปจูน',en:'NEPTUNE',tex:'neptune',fact:'ดาวเนปจูนมีลมความเร็วสูงมาก',cargo:'ข้อมูลความเร็วลม',color:0x729bf3,size:2.6}};
export const routes={quick:['earth','moon','mars','earth'],classic:['earth','moon','mercury','venus','mars','belt','jupiter','saturn','uranus','neptune','earth'],alternate:['earth','moon','venus','mercury','mars','belt','saturn','jupiter','neptune','uranus','earth']};
export const routeTimes={quick:180,classic:420,alternate:420};
export class Mission{
 constructor(){this.reset()}
 reset(){this.route=[];this.i=0;this.phase='menu';this.score=0;this.delivered=0;this.wrong=0;this.manifest=[];this.pending=[];this.held=null;this.deadline=0;this.total=0;this.outcome=null;this.visited=[];this.routeId=null}
 start(route='classic',now=Date.now()){if(!routes[route])return false;this.reset();this.routeId=route;this.route=[...routes[route]];this.deadline=now+routeTimes[route]*1000;this.phase='station';this.arrive();return true}
 get current(){return this.route[this.i]} get next(){return this.route[this.i+1]} get targetTotal(){return Math.max(0,(this.route.length-1)*2)} get progress(){return this.targetTotal?this.delivered/this.targetTotal:0}
 remaining(now=Date.now()){return Math.max(0,Math.ceil((this.deadline-now)/1000))}
 arrive(){if(!this.visited.includes(this.current))this.visited.push(this.current);const arriving=this.manifest.filter(c=>c.dest===this.current);this.delivered+=arriving.length;this.score+=arriving.length*100;this.manifest=this.manifest.filter(c=>c.dest!==this.current);this.held=null;this.pending=[];if(!this.next){this.outcome='complete';this.phase='result';return}this.pending=[{id:this.i+'a',dest:this.next,label:STATIONS[this.current].cargo,scanned:false},{id:this.i+'b',dest:'earth',label:'ข้อมูลวิทยาศาสตร์',scanned:false}];this.total+=2;this.phase='station'}
 collect(id){if(this.phase!=='station'||this.held)return false;const i=this.pending.findIndex(c=>c.id===id);if(i<0)return false;this.held=this.pending.splice(i,1)[0];return true}
 scan(id){if(this.phase!=='station'||!this.held||this.held.id!==id||this.held.scanned)return false;this.held.scanned=true;return true}
 sort(dest){if(!this.held||!this.held.scanned||this.phase!=='station')return false;if(dest!==this.held.dest){this.wrong++;this.score=Math.max(0,this.score-10);return false}this.manifest.push(this.held);this.held=null;this.score+=20;return true}
 travel(){if(this.phase!=='station'||this.held||this.pending.length||!this.next)return false;this.phase='travel';return true}
 land(){if(this.phase!=='travel')return false;this.i++;this.arrive();return true}
 tick(now=Date.now()){if(['station','travel'].includes(this.phase)&&now>=this.deadline){this.outcome='timeout';this.phase='result';return true}return false}
}