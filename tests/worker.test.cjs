const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const path=require('path');
const root=path.resolve(__dirname,'..');
const pending=new Map();
const context={console,Blob,ArrayBuffer,Uint8Array,Date,TextDecoder,TextEncoder,setTimeout,clearTimeout,postMessage(message){const wait=pending.get(message.id);if(!wait)return;if(message.type==='progress')return;pending.delete(message.id);if(message.type==='done')wait.resolve(message.result);else wait.reject(new Error(message.error?.message||'Worker error'));}};
context.self=context;context.window=context;context.globalThis=context;
context.importScripts=(...names)=>{for(const name of names)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'worker.js'),'utf8'),context,{filename:'worker.js'});
const XLSX=context.XLSX;let seq=0;
function request(type,payload={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});Promise.resolve(context.self.onmessage({data:{id,type,...payload}})).catch(reject);});}
function fileBuffer(sheets){const workbook=XLSX.utils.book_new();for(const [name,aoa] of Object.entries(sheets))XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet(aoa,{cellDates:true}),name);return XLSX.write(workbook,{type:'array',bookType:'xlsx'});}
(async()=>{
  const ping=await request('ping');assert.equal(ping.version,'3.5.4');await request('reset');
  const masterHeaders=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','Policy','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount','หมายเหตุ','สถานะไม่สมบูรณ์','สถานะ Blacklist.','ติดปัญหาไม่เข้าในเมนู E','Date','สถานะไม่ issue','จำนวนวันที่ยังไม่ออกกรมธรรม์','ระยะเวลายังไม่ออกกรมธรรม์'];
  const dailyHeaders=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount'];
  const date=new Date(2026,5,28);
  const files=[
    ['master','Master.xlsx',fileBuffer({Data:[masterHeaders,['A','M','Agency','R','Emp','AL','Alien','HP123456001','HP123456',1000,'6999',date,'','E','0','','','','',date,'รอ Issue',1,'1 - 7 วัน']],'ข้อมูลไม่สมบูรณ์':[['สถานะ','Prop ID']],'Black List':[['สถานะ','Prop ID']]})],
    ['issue','ISSUE.xlsx',fileBuffer({Data:[['x']],Check:[['Check P-ID','ออกกรมธรรม์']],ETL:[['No','Prop - ID','Policy','Group']]})],
    ['daily','Daily.xlsx',fileBuffer({Data:[dailyHeaders,['A1','M1','Agency','R1','Emp','AL1','Alien','HP123456001',1000,'7001',date,'','E1','0']]})],
    ['m190','M190.xlsx',fileBuffer({'Policy Detail':[['Prop Id'],['7999']]})]
  ];
  for(const [role,name,buffer] of files){const detected=await request('detect-file',{file:{name,buffer}});assert.equal(detected.role,role);}
  const preflight=await request('validate',{etlText:'1.7998:HP000001:HLABOR'});assert.equal(preflight.ok,true);
  const result=await request('run',{etlText:'',today:new Date(2026,5,29).toISOString()});
  assert.ok(result.masterBuffer instanceof ArrayBuffer);assert.ok(result.issueBuffer instanceof ArrayBuffer);assert.equal(result.summary.WebPreviewTruncated,false);assert.equal(result.rows.length,2);assert.equal(result.names.master,'เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก_WEB_2026-06-29.xlsx');
  console.log('PASS worker.test.cjs',result.runId,result.masterBuffer.byteLength,result.issueBuffer.byteLength);
})().catch(error=>{console.error(error);process.exit(1);});
