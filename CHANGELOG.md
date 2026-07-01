# CHANGELOG

## V3.5.4 Remove Duplicate Check from Preview (2026-07-01)

- ยกเลิกการตรวจข้อมูลซ้ำในหน้า Pending Detail Preview ทั้งหมด
- ลบปุ่มดูเฉพาะข้อมูลซ้ำ ตัวเลขข้อมูลซ้ำ แถวสีแดง และป้าย alienCode ซ้ำ
- หน้ารายละเอียดยังคงแสดง `alienCode` แต่ไม่วิเคราะห์ว่าซ้ำหรือไม่
- ไม่แก้ `engine.js`, `worker.js`, `db.js` หรือ `config.js` และไม่เปลี่ยน Logic การสร้าง Workbook

## V3.5.4 AlienCode Duplicate Preview Fix (2026-07-01)

- เพิ่มคอลัมน์ `alienCode` ในหน้า Pending Detail Preview และ Detail Drawer
- เปลี่ยนกฎตรวจ Duplicate เฉพาะหน้า Preview ให้ใช้ `alienCode` เพียงคอลัมน์เดียว
- ไม่ใช้ `ProposalID + Policy` ในการตัดสินข้อมูลซ้ำอีกต่อไป
- ค่า `alienCode` ว่างจะไม่ถูกนับเป็นข้อมูลซ้ำ
- การตรวจ Duplicate ยังคงเป็น Display-only ไม่ลบหรือแก้ไขข้อมูลใน Workbook
- ไม่แก้ไข `engine.js`, `worker.js`, `db.js`, `config.js`, สูตร Excel หรือ Business Logic เดิม

## V3.5.4 Cyan / Blue Ice UI Refresh Patch (2026-07-01)

- ปรับโทนสีหลักเป็น Cyan + Blue Ice พร้อม Navy/White สำหรับงานองค์กร
- เพิ่มหน้า Login พร้อม Username `OUS9662`, Password `art0204#`, ปุ่มแสดง/ซ่อนรหัสผ่าน และป้องกันการเข้าหน้าระบบเมื่อกรอกผิด
- เพิ่มปุ่มออกจากระบบ โดยสถานะ Login เก็บเฉพาะ Session ของแท็บ Browser
- ปรับหน้า Pending Detail Preview ให้ค้นหา กรอง และคลิกเลือกดูรายละเอียดแต่ละรายการได้ง่ายขึ้น
- ตรวจ Duplicate ด้วยคู่ `ProposalID + Policy`; แถวที่ซ้ำแสดงพื้นแดงและ Badge `ข้อมูลซ้ำ`
- เพิ่มตัวกรองดูเฉพาะข้อมูลซ้ำ, สถานะ, Aging และสรุปจำนวนรายการ
- ปรับตำแหน่งปุ่มรายงานให้เป็นระเบียบ ไม่ลอยทับเนื้อหา
- เปลี่ยนระบบบันทึกภาพรายงานเป็น html2canvas แบบ Local Bundle เพื่อแก้ `Tainted canvases may not be exported`
- ไม่แก้ไข Business Logic ใน `engine.js`, สูตร Excel, Workflow, File Classification หรือ Output Workbook

## V3.5.4 - Excel Date Display Compatibility Fix (2026-06-30)

- แก้วันที่ใน `PV`, `PV Final` และ `Report` ที่แสดงเป็นข้อความ ISO เช่น `2026-06-29T00:00:00.000Z`
- เขียนวันที่ลง XLSX เป็น Excel serial number (`t=n`) แทน ISO date cell (`t=d`)
- กำหนด Number Format ของวันที่รายงานเป็น `dd/mm/yyyy`
- คอลัมน์ `CreateDate` ยังคงแสดงวันและเวลาเป็น `dd/mm/yyyy hh:mm:ss`
- คอลัมน์ `Date` ใน Data, PV, PV Final และ Report แสดงเฉพาะวันที่
- เพิ่ม Regression Test ตรวจชนิดเซลล์และ Number Format หลังเขียนและอ่าน XLSX กลับ
- ไม่เปลี่ยน Logic จำนวนกรมธรรม์, ยอดเบี้ย, Status หรือ Aggregation จาก V3.5.3

## V3.5.3 - PV / PV Final / Report Golden Reconciliation Fix (2026-06-30)

- รักษาสถานะเดิมของแต่ละแถวจาก Master คอลัมน์ Q/R/S/U แทนการเปลี่ยนรายการ Carry Forward ทั้งหมดเป็น Menu E
- รายการเดิมที่เป็น `รอ Issue` ยังคงเป็น `รอ Issue`; รายการเดิมที่เป็น Menu E จึงคงเป็น Menu E
- รายการใหม่จาก Daily เริ่มที่ `รอ Issue` เว้นแต่เข้าเงื่อนไข Blacklist หรือข้อมูลไม่สมบูรณ์
- PV รวมรายละเอียดซ้ำเป็นระดับกรมธรรม์ และ Sum TotalPremium จากรายละเอียดทุกแถว
- PV Final และ Report ใช้ฐาน Aggregation เดียวกัน
- ปรับ PV ให้ Status อยู่แถว 1, Header อยู่แถว 2 และไม่มีแถวว่างเกิน
- ปรับ Report ให้เว้นหนึ่งแถวระหว่าง Block และไม่สร้าง Block ว่าง
- เพิ่ม Golden Regression เทียบไฟล์ Manual จริง: 96 กรมธรรม์ ยอดเบี้ย 202,610.00

# BLACKWOLF CHANGELOG

## V3.5.1 - Logic Clean Build (2026-06-30)

### Business Logic

- อนุญาต Status `(blank)` ตามกฎงานจริง
- อ่านวันเริ่มต้นจาก Master `Data > Date` คอลัมน์ T เท่านั้น
- บังคับ Manual Start Date เมื่อ Master ไม่มี Date ที่อ่านได้
- Carry Forward รายการค้างเดิมและป้องกันการนำแถวเดิมเข้าซ้ำข้ามวันด้วย Multiset Reconciliation
- เก็บ Duplicate จริงจากต้นทางครบทุกแถว
- ลบรายการจาก Master เฉพาะ ProposalID ที่ยืนยันจาก M190 หรือ Auto-Mail 7.2 รอบปัจจุบัน
- Carry Forward SM และ Blacklist จนกว่า ProposalID จะออกกรมธรรม์

### ISSUE Working File

- สร้างไฟล์ ISSUE ใหม่ทุก Run
- ล้าง Data, Check และ ETL เดิมก่อนสร้าง Output
- Check มีเฉพาะ M190 รอบปัจจุบัน
- ETL มีเฉพาะ Auto-Mail 7.2 รอบปัจจุบัน
- ข้อมูลเก่าใน Check/ETL ใช้ตรวจโครงสร้างเท่านั้นและไม่ใช้ตัด Master

### Excel Output

- สร้าง Working XLSX 2 ไฟล์พร้อมวันที่ Run ในชื่อไฟล์
- Master มีสูตรและ Cached Value คอลัมน์ P:W
- Report ไม่สร้าง Block ว่าง
- `_Audit` บันทึก Reconciliation และรายการที่ถูกลบเพราะออกกรมธรรม์

### Architecture

- รวม Business Logic ไว้ที่ `engine.js` แห่งเดียว
- `worker.js` เป็น Thin Worker ไม่มีสำเนา Logic
- Worker cache นำ Workbook ที่ Parse ระหว่างการจำแนกไฟล์กลับมาใช้ใน Preflight/Run เพื่อลดงานซ้ำสำหรับไฟล์ขนาดใหญ่
- ลบ Embedded/Inline Worker bundle ที่ซ้ำซ้อน
- ใช้ `config.js` เป็น Source of Truth สำหรับ Version, Storage และชื่อ Output
- จำแนกไฟล์จาก Sheet/Header เป็นหลัก ชื่อไฟล์เป็น Hint เฉพาะกรณีจำเป็น

### UI / History

- เพิ่ม Manual Start Date
- เพิ่มปุ่มดาวน์โหลด Master และ ISSUE แยกกัน
- Run History เก็บใน Browser 4 วัน พร้อมคำเตือนเรื่อง Clear Browser Data
- เพิ่มคู่มือ V3.5.1 และ Quick Guide ใหม่

## Legacy Releases

รายละเอียด V3.4 และรุ่นก่อนหน้าเก็บไว้ในไฟล์ Changelog เดิมเพื่อใช้อ้างอิงเท่านั้น


## alienCode-only final rule
- ตรวจข้อมูลซ้ำจาก `alienCode` เพียงคอลัมน์เดียว
- ไม่ใช้ `ProposalID`, `Policy`, `CreateDate`, `Status` หรือคอลัมน์อื่นในการตัดสิน
- ค่า `alienCode` ว่างไม่ถือว่าซ้ำ
- ต้องพบ alienCode เดียวกันในอย่างน้อย 2 แถวที่แตกต่างกันจึงเป็นข้อมูลซ้ำ

## MTI Navy Color Theme (Color-only)
- ปรับเฉพาะสี UI เป็น Navy / Steel Blue / Ice Blue ตามภาพอ้างอิง MTI Labour Portal
- ไม่แก้ Layout และไม่แก้ JavaScript หรือ Workflow Logic
- เพิ่ม `css/mti-navy-theme.css` และโหลดหลังชุดสีเดิม
