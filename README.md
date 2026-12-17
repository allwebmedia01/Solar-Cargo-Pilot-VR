# Solar Cargo Pilot VR · V0.1
เกมสื่อการเรียนรู้ 3D WebXR สำหรับ PC และ Meta Quest 3S. ใช้เมาส์หรือ controller trigger. สองเส้นทาง 7 นาที เก็บและแยกสัมภาระ 20 แคปซูล ส่งเมื่อถึงปลายทาง. ดวงอาทิตย์เป็นฉากสังเกต ไม่มีลงจอด. ดาวแก๊สใช้สถานีสมมติในวงโคจร ไม่ลงพื้นผิว. ระยะ เวลา สถานี และตัวอย่างสัมภาระเป็นการจำลอง.

Run: npm test; npm start; http://localhost:4177. WebXR requires HTTPS or localhost. Upload contents of web-preview to a dedicated FTPS directory. Quest Browser: Enter VR. No native APK yet.

Planet textures: Solar System Scope, CC BY 4.0 (https://www.solarsystemscope.com/textures/); star map NASA GSFC; Three.js MIT; Sarabun OFL; assets reused from local Space-Mission-VR. Institution logo from source project. No voice recording yet.
## V0.2 cockpit panorama
Five 2:1 cockpit texture slots, live window alpha cutout, fixed inside-facing shell, selectable on desktop and VR start menu. Desktop drag now supports full yaw and near-vertical pitch. A procedural 360 room is the fallback. Extract the separately supplied cockpit asset pack into this repository before publishing to load the five generated textures by default. This is a monoscopic panorama; it does not provide true 6DoF interior geometry.
