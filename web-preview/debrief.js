// Post-mission star card: one short fact and one two-choice question per destination.
export const DEBRIEF_BONUS=200;
export const STAR_CARDS={
 moon:{name:'ดวงจันทร์',fact:'ดวงจันทร์เป็นบริวารธรรมชาติของโลก',question:'ดวงจันทร์โคจรรอบโลกครบรอบใช้เวลาประมาณเท่าไร?',choices:['27 วัน','1 ปี'],answer:0,why:'ประมาณ 27 วัน ดวงจันทร์จึงเปลี่ยนตำแหน่งบนท้องฟ้าทุกคืน'},
 mars:{name:'ดาวอังคาร',fact:'จากโลกมองเห็นดาวอังคารเป็นสีแดงส้ม',question:'ดาวอังคารเป็นสีแดงเพราะอะไร?',choices:['น้ำทะเลสีแดง','เหล็กออกไซด์ (สนิม)'],answer:1,why:'พื้นผิวมีเหล็กออกไซด์หรือสนิมปนอยู่ในดินและฝุ่น'},
 venus:{name:'ดาวศุกร์',fact:'ดาวศุกร์ร้อนกว่าดาวพุธ ทั้งที่อยู่ไกลดวงอาทิตย์กว่า',question:'ทำไมดาวศุกร์จึงร้อนที่สุดในระบบสุริยะ?',choices:['เมฆและก๊าซคาร์บอนไดออกไซด์เก็บความร้อน','อยู่ใกล้ดวงอาทิตย์ที่สุด'],answer:0,why:'บรรยากาศหนาเป็นเรือนกระจก ผิวดาวร้อนราว 465 °C'},
 mercury:{name:'ดาวพุธ',fact:'ดาวพุธเป็นดาวเคราะห์ที่ใกล้ดวงอาทิตย์ที่สุด',question:'หนึ่งปีบนดาวพุธยาวประมาณเท่าไร?',choices:['88 วันโลก','365 วันโลก'],answer:0,why:'ดาวพุธโคจรรอบดวงอาทิตย์ครบรอบใน 88 วันโลก'},
 jupiter:{name:'ดาวพฤหัสบดี',fact:'ดาวพฤหัสบดีเป็นดาวเคราะห์ที่ใหญ่ที่สุด',question:'จุดแดงใหญ่บนดาวพฤหัสบดีคืออะไร?',choices:['ภูเขาไฟ','พายุขนาดยักษ์'],answer:1,why:'เป็นพายุหมุนขนาดใหญ่ที่สังเกตพบมานานหลายร้อยปี'},
 uranus:{name:'ดาวยูเรนัส',fact:'ดาวยูเรนัสหมุนตัวแทบจะตะแคงข้าง',question:'แกนหมุนของดาวยูเรนัสเอียงประมาณกี่องศา?',choices:['23°','98°'],answer:1,why:'เอียงราว 98° ต่างจากโลกที่เอียงประมาณ 23°'},
 neptune:{name:'ดาวเนปจูน',fact:'ดาวเนปจูนเป็นดาวเคราะห์ที่ไกลดวงอาทิตย์ที่สุด',question:'ลมบนดาวเนปจูนเป็นอย่างไร?',choices:['สงบนิ่ง','แรงที่สุดในระบบสุริยะ'],answer:1,why:'ความเร็วลมสูงได้กว่า 2,000 กม./ชม.'},
 saturn:{name:'ดาวเสาร์',fact:'ดาวเสาร์มีวงแหวนสว่างล้อมรอบ',question:'วงแหวนดาวเสาร์ส่วนใหญ่ทำจากอะไร?',choices:['น้ำแข็งและหิน','ก๊าซร้อน'],answer:0,why:'เป็นก้อนน้ำแข็งและหินขนาดต่าง ๆ โคจรรอบดาว'}
};
export function starCard(id){return STAR_CARDS[id]||null}
// Returns the outcome for a chosen answer; unknown ids or choices earn nothing.
export function gradeAnswer(id,choice){
 const card=starCard(id);
 if(!card||!Number.isInteger(choice)||choice<0||choice>=card.choices.length)return {correct:false,bonus:0};
 const correct=choice===card.answer;
 return {correct,bonus:correct?DEBRIEF_BONUS:0}
}
