# BLACKWOLF V3.5.4 - Professional Browser Workflow

## การเข้าสู่ระบบของชุด UI Refresh

- Username: `OUS9662`
- Password: `art0204#`
- กดไอคอนรูปตาเพื่อแสดง/ซ่อนรหัสผ่าน
- กรอกข้อมูลผิดจะไม่สามารถเข้าสู่หน้าทำงานได้
- สถานะการเข้าสู่ระบบเก็บเฉพาะ Session ของแท็บ Browser และจะถูกล้างเมื่อกด “ออกจากระบบ”
- หมายเหตุ: เนื่องจากโปรแกรมเป็นเว็บแบบ Static/Offline การ Login นี้เป็น Client-side Access Gate ไม่ใช่ระบบยืนยันตัวตนจาก Server

## จุดเพิ่มใหม่ในหน้า Pending Detail Preview

- แสดง `ProposalID`, `Policy`, `alienCode`, `CreateDate`, `Premium`, `Status`, `Aging` ครบถ้วน
- คลิกแต่ละแถวเพื่อเปิดรายละเอียดด้านขวา
- กรองตามสถานะและช่วง Aging ได้
- ระบบตรวจ Duplicate เป็นส่วนแสดงผลเท่านั้น ไม่ลบหรือเปลี่ยนข้อมูลใน Excel


ระบบ Browser สำหรับตรวจรายการกรมธรรม์แรงงานต่างด้าวที่ยังไม่ออก โดยประมวลผลภายในเครื่องด้วย JavaScript และ Background Web Worker ไม่ใช้ PowerShell หรือ Excel COM

## ไฟล์หลัก 2 ไฟล์

ระบบรับไฟล์หลักต่อเนื่องทุกวันและสร้าง Output ใหม่ทั้งสองไฟล์

1. `เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก...xlsx` - เก็บ Backlog, สูตร P:W, PV และ Report
2. `เช็คสถานะ ISSUE...xlsx` - เก็บ Data, Check และ ETL ของรอบปัจจุบัน

ชื่อ Output:

- `เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก_WEB_YYYY-MM-DD.xlsx`
- `เช็คสถานะ ISSUE_WEB_YYYY-MM-DD.xlsx`
- `Report_YYYY-MM-DD.png`

## วิธีเปิดใช้งาน

1. แตกไฟล์ ZIP ทั้งโฟลเดอร์
2. ดับเบิลคลิก `START_LOCAL_WEB.bat`
3. Browser จะเปิด `http://127.0.0.1:8765`
4. แนบ Required files 4 ไฟล์: Master, เช็คสถานะ ISSUE, Daily Report และ M190
5. แนบ SM, Blacklist หรือ Auto-Mail 7.2 ตามที่มี
6. กด `ตรวจสอบไฟล์`
7. เมื่อ Preflight ผ่าน กด `Run & Create 2 Excel Files`
8. ดาวน์โหลด Master และ ISSUE เก็บเองทุกวัน

> แนะนำให้เปิดผ่าน `START_LOCAL_WEB.bat` หรือ GitHub Pages เพื่อใช้ Background Worker เต็มรูปแบบ การเปิด `index.html` ด้วย `file://` จะใช้ Main-thread fallback และอาจช้ากว่าเมื่อไฟล์มีขนาดใหญ่

## Logic สำคัญ

- Status `(blank)` นำมาประมวลผลได้
- วันเริ่มต้นอ่านจาก Master ชีต `Data` คอลัมน์ T หัวข้อ `Date`
- ถ้า Master ไม่มี Date ต้องกรอก Manual Start Date ก่อน Run
- Carry Forward รายการค้างเดิม รวม Duplicate จริงจากต้นทาง
- รักษาสถานะเดิมรายแถวจาก Master: แถวที่เดิมเป็น `รอ Issue` ยังคงรอ Issue และแถวที่เดิมเป็น `ติดปัญหาไม่เข้าในเมนู E` จึงคงสถานะนั้น; รายการใหม่จาก Daily เริ่มที่ `รอ Issue`
- PV และ PV Final รวมข้อมูลระดับกรมธรรม์ โดย Sum TotalPremium จากรายละเอียดทุกแถว ไม่คัดลอก Data ดิบทั้งชุด
- Report คำนวณจากฐานเดียวกับ PV Final เพื่อให้ Count of Policy และยอดเบี้ยตรงกัน
- ลบจาก Backlog เฉพาะ ProposalID ที่พบใน M190 หรือ Auto-Mail 7.2 รอบปัจจุบัน
- Check เดิมและ ETL เดิมในไฟล์ ISSUE ถูกล้างและไม่ใช้ตัดรายการ
- Check ใหม่มี M190 รอบปัจจุบัน
- ETL ใหม่มี Auto-Mail 7.2 รอบปัจจุบัน
- SM และ Blacklist เดิมคงอยู่จนกว่า ProposalID จะออกกรมธรรม์
- Report ไม่สร้าง Block ที่ไม่มีข้อมูล
- Business Logic อยู่ใน `engine.js` เพียงแห่งเดียว

## Run History

Run History บันทึกใน Browser อัตโนมัติเป็นเวลา 4 วัน แต่เป็นพื้นที่ชั่วคราว ข้อมูลอาจหายเมื่อ Clear Browser Data, เปลี่ยน Browser/Profile หรือถอนการติดตั้ง Browser จึงต้องดาวน์โหลดไฟล์สำคัญเก็บเอง

## โครงสร้างโปรแกรม

- `config.js` - Version, Storage namespace และชื่อ Output กลาง
- `engine.js` - Business Logic ทั้งหมด
- `worker.js` - Background Worker ที่เรียกใช้ Engine
- Worker ใช้ Workbook ที่อ่านไว้ระหว่างการจำแนกไฟล์ต่อใน Preflight/Run จึงไม่ Parse ไฟล์ขนาดใหญ่ซ้ำโดยไม่จำเป็น
- `app.js` - UI, Preflight, Download, Dashboard และ History
- `db.js` - IndexedDB สำหรับ Run History 4 วัน
- `styles.css` + `css/` - CSS แบบแยกโมดูล
- `vendor/` - xlsx-js-style และ License
- `tests/` - Engine และ Worker regression tests
- `SOP_V3.5.4.md` - SOP ฉบับข้อความ
- `assets/BLACKWOLF_User_Manual_V3.5.4.pdf` - คู่มือใช้งาน

## ความเป็นส่วนตัว

ไฟล์ถูกอ่านและประมวลผลภายใน Browser ของเครื่องผู้ใช้ ระบบไม่ส่งข้อมูลไป Server แต่การใช้งานผ่าน Hosting ขององค์กรควรใช้ HTTPS และนโยบายความปลอดภัยขององค์กรตามปกติ

## Pending Detail Preview — เวอร์ชันปัจจุบัน
- แสดงคอลัมน์ `alienCode` เพื่อใช้อ้างอิงและค้นหา
- ไม่มีการตรวจหรือแจ้งเตือนข้อมูลซ้ำในหน้า Preview
- ไม่มีการทำสีแดง ไม่มีป้ายข้อมูลซ้ำ และไม่มีตัวกรองเฉพาะข้อมูลซ้ำ
- การแก้ไขนี้เป็นระดับ UI เท่านั้น ไม่เปลี่ยน Logic การสร้างไฟล์ Excel หรือ Workflow หลัก
