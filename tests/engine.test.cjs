const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const path=require('path');

const root=path.resolve(__dirname,'..');
const context={console,Blob,ArrayBuffer,Uint8Array,Date,TextDecoder,TextEncoder,setTimeout,clearTimeout};
context.window=context;context.self=context;context.globalThis=context;
vm.createContext(context);
for(const file of ['config.js','vendor/xlsx-js-style.min.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const XLSX=context.XLSX;
const Engine=context.BlackwolfEngine;

function wb(sheets){const workbook=XLSX.utils.book_new();for(const [name,aoa] of Object.entries(sheets))XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet(aoa,{cellDates:true}),name);return workbook;}
const masterHeaders=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','Policy','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount','หมายเหตุ','สถานะไม่สมบูรณ์','สถานะ Blacklist.','ติดปัญหาไม่เข้าในเมนู E','Date','สถานะไม่ issue','จำนวนวันที่ยังไม่ออกกรมธรรม์','ระยะเวลายังไม่ออกกรมธรรม์'];
const dailyHeaders=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount'];
function masterRow(id,date,premium=1000,status='เสร็จสมบูรณ์'){return['A'+id,'M','Agency '+id,'R'+id,'Emp','AL'+id,'Alien','HP123456001','HP123456',premium,id,date,status,'E'+id,'0','','','','',date,'รอ Issue',1,'1 - 7 วัน'];}
function dailyRow(id,date,premium=1000,status='เสร็จสมบูรณ์'){return['A'+id,'M','Agency '+id,'R'+id,'Emp','AL'+id,'Alien','HP123456001',premium,id,date,status,'E'+id,'0'];}

const d27=new Date(2026,5,27),d28=new Date(2026,5,28),d29=new Date(2026,5,29),d30=new Date(2026,5,30);
const workbooks={
  master:wb({
    Data:[masterHeaders,(()=>{const row=masterRow('6999',d27,900);row[18]='ติดปัญหาไม่เข้าในเมนู E';row[20]='ติดปัญหาไม่เข้าในเมนู E';return row;})(),masterRow('7002',d28,2000),masterRow('7003',d28,3000)],
    'ข้อมูลไม่สมบูรณ์':[['สถานะ','Prop ID'],['ข้อมูลไม่สมบูรณ์','7002']],
    'Black List':[['สถานะ','Prop ID'],['Blacklist','7003']]
  }),
  issue:wb({
    Data:[['old']],
    Check:[['Check P-ID','ออกกรมธรรม์'],['7004','ออกกรมธรรม์']],
    ETL:[['No','Prop - ID','Policy','Group'],[1,'7006','HPOLD','HLABOR']]
  }),
  daily:wb({Data:[dailyHeaders,
    dailyRow('7002',d28,2000),
    dailyRow('7003',d28,3000),
    dailyRow('7001',d29,1100),
    dailyRow('7004',d29,1400,''),
    dailyRow('7005',d29,1500),
    dailyRow('7006',d29,1600),
    dailyRow('7006',d29,1600),
    dailyRow('7007',d29,1700,'ยกเลิก')
  ]}),
  m190:wb({'Policy Detail':[['Prop Id'],['7001'],['7001']]})
};
const files={master:{name:'anything-a.xlsx'},issue:{name:'anything-b.xlsx'},daily:{name:'anything-c.xlsx'},m190:{name:'anything-d.xlsx'}};

(async()=>{
  assert.equal(Engine.detectWorkbookRole(workbooks.master,'x.xlsx').role,'master');
  const masterAO=wb({Data:[masterHeaders.slice(0,15),masterRow('6998',d27).slice(0,15)]});
  assert.equal(Engine.detectWorkbookRole(masterAO,'completely-unknown.xlsx').role,'master','A:O Master must be detected from Policy structure, not filename');
  assert.equal(Engine.detectWorkbookRole(workbooks.issue,'x.xlsx').role,'issue');
  assert.equal(Engine.detectWorkbookRole(workbooks.daily,'x.xlsx').role,'daily');
  assert.equal(Engine.detectWorkbookRole(workbooks.m190,'x.xlsx').role,'m190');

  const preflight=await Engine.preflight(workbooks,files,'1.7005:HP000005:HLABOR');
  assert.equal(preflight.ok,true);
  assert.equal(preflight.issueOldCheckRows,1);
  assert.equal(preflight.issueOldEtlRows,1);

  const unsafeMaster=wb({Data:[masterHeaders,masterRow('6999',d27,900)],'ข้อมูลไม่สมบูรณ์':[['สถานะ','Prop ID']],'Black List':[['สถานะ','Prop ID']],_Audit:[['Key','Value'],['Version','3.5.1']]});
  const unsafeWorkbooks={...workbooks,master:unsafeMaster};
  const unsafePreflight=await Engine.preflight(unsafeWorkbooks,files,'');
  assert.equal(unsafePreflight.ok,false,'known-bad web Master version must be blocked');
  assert.ok(unsafePreflight.results.some(item=>item.field==='masterVersion'&&!item.ok));
  await assert.rejects(()=>Engine.run({workbooks:unsafeWorkbooks,etlText:'',today:d30}),/Master ถูกสร้างด้วย BLACKWOLF V3.5.1/);

  const result=await Engine.run({workbooks,etlText:'1.7005:HP000005:HLABOR',today:d30});
  assert.equal(result.summary.DateStart,'2026-06-28');
  assert.equal(result.summary.DailyBlankStatusAccepted,1);
  assert.equal(result.summary.DailyRowsAfterDateStatusFilter,7);
  assert.equal(result.summary.DailyRowsSkippedAlreadyCarried,2);
  assert.equal(result.summary.DailyRowsAddedToBacklog,5);
  assert.equal(result.summary.IssuedRowsRemoved,2);
  assert.equal(result.summary.TotalRows,6);
  assert.equal(result.summary.TotalPolicies,5);
  assert.equal(result.rows.filter(row=>row.ProposalID==='7006').length,2,'duplicate rows must be preserved');
  assert.ok(result.rows.some(row=>row.ProposalID==='7004'),'old ISSUE Check must be ignored');
  assert.equal(result.rows.find(row=>row.ProposalID==='7002').PendingStatus,'ข้อมูลไม่สมบูรณ์');
  assert.equal(result.rows.find(row=>row.ProposalID==='7003').PendingStatus,'Blacklist');

  assert.equal(result.rows.find(row=>row.ProposalID==='6999').PendingStatus,'ติดปัญหาไม่เข้าในเมนู E','explicit Menu E status from Master must be preserved');
  assert.equal(result.rows.find(row=>row.ProposalID==='7004').PendingStatus,'รอ Issue','new Daily row must remain waiting even when its date is before run date');
  const waitingMaster=wb({Data:[masterHeaders,masterRow('6888',d27,800)]});
  const waitingRows=Engine.internals.extractMasterData(waitingMaster).rows;
  const waitingClassified=Engine.internals.classifyPending(waitingRows,[],[],[],d30);
  assert.equal(waitingClassified.pending[0].PendingStatus,'รอ Issue','Master carry-forward waiting status must not be changed to Menu E');
  const aggregated=Engine.preview.aggregatePvRows(result.rows);
  assert.equal(aggregated.length,5,'PV/PV final must contain one aggregated row per pivot group');
  assert.equal(aggregated.find(row=>row.ProposalID==='7006').TotalPremium,3200,'duplicate detail premiums must be summed into one policy row');
  assert.equal(result.summary.PendingPolicies,2);
  assert.equal(result.summary.MenuEPolicies,1);
  assert.equal(result.outputs.names.master,'เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก_WEB_2026-06-30.xlsx');
  assert.equal(result.outputs.names.issue,'เช็คสถานะ ISSUE_WEB_2026-06-30.xlsx');

  const masterBuffer=await result.outputs.master.arrayBuffer();
  const masterOut=XLSX.read(masterBuffer,{type:'array',cellDates:true,cellStyles:true});
  assert.deepEqual(Array.from(masterOut.SheetNames.slice(0,6)),['Data','ข้อมูลไม่สมบูรณ์','Black List','PV','PV Final','Report']);
  assert.ok(masterOut.Sheets.Data.P2.f,'P formula missing');
  assert.ok(masterOut.Sheets.Data.Q2.f,'Q formula missing');
  assert.equal(masterOut.Sheets.Data.S2.f,undefined,'Menu E must be a stored carry-forward result, not a date formula');
  assert.equal(masterOut.Sheets.Data.S2.v,'ติดปัญหาไม่เข้าในเมนู E');
  assert.ok(masterOut.Sheets.Data.T2.f,'T formula missing');
  assert.ok(masterOut.Sheets.Data.U2.f,'U formula missing');
  assert.ok(masterOut.Sheets.Data.V2.f,'V formula missing');
  assert.ok(masterOut.Sheets.Data.W2.f,'W formula missing');
  assert.equal(masterOut.Sheets.Data.W1.v,'ระยะเวลายังไม่ออกกรมธรรม์');

  assert.equal(masterOut.Sheets.PV.A1.v,'Status');
  assert.equal(masterOut.Sheets.PV.B1.v,'(All)');
  assert.equal(masterOut.Sheets.PV['!ref'],'A1:I7','PV must contain 5 aggregated rows and no extra Grand Total row');
  const pvFinalValues=XLSX.utils.sheet_to_json(masterOut.Sheets['PV Final'],{header:1,raw:true,defval:null});
  assert.equal(pvFinalValues.length,6,'PV final must have one header plus 5 aggregated policy rows');
  assert.equal(pvFinalValues.filter(row=>row[4]==='7006').length,1);
  assert.equal(pvFinalValues.find(row=>row[4]==='7006')[8],3200);
  const reportValues=Object.values(masterOut.Sheets.Report).filter(cell=>cell&&typeof cell==='object'&&'v'in cell).map(cell=>cell.v);
  assert.ok(!reportValues.includes('ไม่มีรายการ'),'Report must not create empty blocks');
  assert.ok(masterOut.Sheets['ข้อมูลไม่สมบูรณ์'].B2.v==='7002');
  assert.ok(masterOut.Sheets['Black List'].B2.v==='7003');

  const issueBuffer=await result.outputs.issue.arrayBuffer();
  const issueOut=XLSX.read(issueBuffer,{type:'array',cellDates:true,cellStyles:true});
  assert.deepEqual(Array.from(issueOut.SheetNames.slice(0,3)),['Data','Check','ETL']);
  assert.equal(issueOut.Sheets.Check.A2.v,'7001');
  assert.equal(issueOut.Sheets.Check.A3.v,'7001');
  assert.equal(issueOut.Sheets.Check.A4,undefined,'Check must contain only current M190 rows; old or Auto-Mail rows remained');
  assert.equal(issueOut.Sheets.ETL.B2.v,'7005');
  assert.equal(issueOut.Sheets.ETL.B3,undefined,'old ETL rows remained');

  const noDate={...workbooks,master:wb({Data:[masterHeaders,masterRow('6999',d27).map((value,index)=>index===19?'':value)],'ข้อมูลไม่สมบูรณ์':[['สถานะ','Prop ID']],'Black List':[['สถานะ','Prop ID']]})};
  const failed=await Engine.preflight(noDate,files,'');
  assert.equal(failed.ok,false);
  const passed=await Engine.preflight(noDate,files,'','2026-06-28');
  assert.equal(passed.ok,true);
  const manualResult=await Engine.run({workbooks:noDate,etlText:'',manualStartDate:'2026-06-28',today:d30});
  assert.equal(manualResult.summary.DateMode,'MANUAL_START_DATE');

  console.log('PASS engine.test.cjs',result.runId,result.summary.TotalRows,Array.from(masterOut.SheetNames),Array.from(issueOut.SheetNames));
})().catch(error=>{console.error(error);process.exit(1);});
