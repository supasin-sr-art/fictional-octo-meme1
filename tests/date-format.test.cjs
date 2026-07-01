const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const path=require('path');
const root=path.resolve(__dirname,'..');
const context={console,Blob,ArrayBuffer,Uint8Array,Date,TextDecoder,TextEncoder,setTimeout,clearTimeout};
context.window=context;context.self=context;context.globalThis=context;
vm.createContext(context);
for(const file of ['config.js','vendor/xlsx-js-style.min.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const E=context.BlackwolfEngine;
const X=context.XLSX;
const pending=[{
  AgencyCode:'A001',Mticode:'',AgencyName:'Agency',RequestCode:'R1',employeeName:'Employee',alienCode:'AL1',alienNameEn:'ALIEN',CertificateNo:'HP1-1',Policy:'HP1',TotalPremium:990,ProposalID:'P1',CreateDate:new Date(2026,5,29,8,30,0),Status:'',EPropID:'E1',Discount:0,
  Note:'',IncompleteStatus:'',BlacklistStatus:'',MenuEProblem:'',Date:new Date(2026,5,29),PendingStatus:'รอ Issue',AgingDays:1,PendingRange:'1 - 7 วัน'
}];
const summary={TotalPremium:990,TotalPolicies:1};
const wb=E.internals.buildMasterWorkbook({pending,smIds:[],blIds:[],processedAt:new Date(2026,5,30),removedRows:[]},summary);
const checks=[
  ['Data','L2','dd/mm/yyyy hh:mm:ss'],['Data','T2','dd/mm/yyyy'],
  ['PV','A3','dd/mm/yyyy'],['PV Final','A2','dd/mm/yyyy'],['Report','A12','dd/mm/yyyy']
];
for(const [sheet,address,format] of checks){
  const cell=wb.Sheets[sheet][address];
  assert(cell,`${sheet}!${address} missing`);
  assert.equal(cell.t,'n',`${sheet}!${address} must be numeric Excel date, got ${cell.t}`);
  assert.equal(cell.z,format,`${sheet}!${address} format mismatch`);
  assert.equal(typeof cell.v,'number');
}
const out=X.write(wb,{bookType:'xlsx',type:'buffer',compression:true,cellDates:false,cellStyles:true});
const roundTrip=X.read(out,{type:'buffer',cellDates:false,cellNF:true,raw:true});
for(const [sheet,address,format] of checks){
  const cell=roundTrip.Sheets[sheet][address];
  assert.equal(cell.t,'n',`round-trip ${sheet}!${address} must remain numeric`);
  assert.equal(cell.z,format,`round-trip ${sheet}!${address} format mismatch`);
}
console.log('PASS date-format.test.cjs',checks.length,'date cells are numeric Excel dates');
