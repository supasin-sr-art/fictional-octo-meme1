const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const path=require('path');
const root=path.resolve(__dirname,'..');
const context={console,Blob,ArrayBuffer,Uint8Array,Date,TextDecoder,TextEncoder,setTimeout,clearTimeout};
context.window=context;context.self=context;context.globalThis=context;
vm.createContext(context);
for(const file of ['config.js','vendor/xlsx-js-style.min.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const Engine=context.BlackwolfEngine;
const rows=[];
let seq=0;
function addPolicy(date,status,days,detailCount,policyPremium){
  seq++;
  const policy=`HPG${String(seq).padStart(6,'0')}`;
  const proposal=`PG${String(seq).padStart(8,'0')}`;
  let written=0;
  for(let i=0;i<detailCount;i++){
    const amount=i===detailCount-1?policyPremium-written:Math.floor((policyPremium/detailCount)*100)/100;
    written+=amount;
    rows.push({Date:date,Policy:policy,Mticode:'',AgencyName:`Agency ${seq}`,ProposalID:proposal,PendingStatus:status,AgingDays:days,PendingRange:'1 - 7 วัน',TotalPremium:amount});
  }
}
const d26=new Date(2026,5,26),d27=new Date(2026,5,27),d29=new Date(2026,5,29),d30=new Date(2026,5,30);
[ [1,990],[5,4950],[10,9900],[10,9900],[10,9900] ].forEach(([count,premium])=>addPolicy(d26,'ติดปัญหาไม่เข้าในเมนู E',4,count,premium));
[ [1,990],[2,1980],[2,1980] ].forEach(([count,premium])=>addPolicy(d27,'ติดปัญหาไม่เข้าในเมนู E',3,count,premium));
for(let i=0;i<63;i++)addPolicy(d29,'รอ Issue',1,2,1980);
addPolicy(d29,'รอ Issue',1,1,2790);
addPolicy(d29,'รอ Issue',1,1,3990);
for(let i=0;i<22;i++)addPolicy(d30,'รอ Issue',0,i<7?2:1,990);
addPolicy(d30,'รอ Issue',0,1,8720);
assert.equal(rows.length,199);
const pv=Engine.preview.aggregatePvRows(rows);
assert.equal(pv.length,96);
assert.equal(pv.reduce((total,row)=>total+row.TotalPremium,0),202610);
const aging=Engine.preview.groupByAging(rows);
assert.deepEqual(Array.from(aging[0]),[1,'1 - 7 วัน',96,202610]);
const waiting=Engine.preview.groupStatusRows(rows,'รอ Issue');
const menuE=Engine.preview.groupStatusRows(rows,'ติดปัญหาไม่เข้าในเมนู E');
assert.deepEqual(waiting.map(row=>[Engine.normalize.dateKey(row[0]),row[1],row[2],row[3]]),[
  ['2026-06-29',1,65,131520],
  ['2026-06-30',0,23,30500]
]);
assert.deepEqual(menuE.map(row=>[Engine.normalize.dateKey(row[0]),row[1],row[2],row[3]]),[
  ['2026-06-26',4,5,35640],
  ['2026-06-27',3,3,4950]
]);
console.log('PASS golden-report.test.cjs',rows.length,'detail rows ->',pv.length,'policies',202610);
