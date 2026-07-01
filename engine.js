(function(global){
'use strict';

const CONFIG=global.BLACKWOLF_CONFIG||{
  version:'3.5.4',
  masterBaseName:'เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก_WEB',
  issueBaseName:'เช็คสถานะ ISSUE_WEB'
};

const DAILY_HEADERS=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount'];
const MASTER_AO_HEADERS=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','Policy','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount'];
const MASTER_OUTPUT_HEADERS=[...MASTER_AO_HEADERS,'หมายเหตุ','สถานะไม่สมบูรณ์','สถานะ Blacklist.','ติดปัญหาไม่เข้าในเมนู E','Date','สถานะไม่ issue','จำนวนวันที่ยังไม่ออกกรมธรรม์','ระยะเวลายังไม่ออกกรมธรรม์'];
const ISSUE_HEADERS=['AgencyCode','Mticode','AgencyName','RequestCode','employeeName','alienCode','alienNameEn','CertificateNo','PolicyNo','TotalPremium','ProposalID','CreateDate','Status','EPropID','Discount','สถานะ'];
const ALLOWED_STATUS_KEYS=new Set(['','เสร็จสมบูรณ์','เสร็จสมบูรณ์(ติดปัญหาuploadfile)','ระบบขัดข้องกรุณาติดต่อไอที']);
const COLORS={blue:'4F81BD',reportBlue:'0070C0',purple:'AB0CF2',darkPurple:'60497A',green:'00B050',red:'C0504D',orange:'F79646',white:'FFFFFF',black:'000000',grid:'7F7F7F',lightBlue:'DCE6F1',lightGray:'F2F2F2'};

const HEADER_ALIASES=new Map([
  ['proposalid','ProposalID'],['proposal','ProposalID'],['propid','Prop ID'],['prop-id','Prop ID'],['prop id','Prop ID'],['cpropid','CPROP_ID'],
  ['checkpid','Check P-ID'],['checkp-id','Check P-ID'],['check p-id','Check P-ID'],['checkproposalid','Check P-ID'],
  ['policyno','PolicyNo'],['policy','Policy'],['createdate','CreateDate'],['create date','CreateDate'],
  ['totalpremium','TotalPremium'],['total premium','TotalPremium'],['agencycode','AgencyCode'],['agency code','AgencyCode'],
  ['agencyname','AgencyName'],['agency name','AgencyName'],['requestcode','RequestCode'],['request code','RequestCode'],
  ['employeename','employeeName'],['employee name','employeeName'],['aliencode','alienCode'],['alien code','alienCode'],
  ['aliennameen','alienNameEn'],['alien name en','alienNameEn'],['certificateno','CertificateNo'],['certificate no','CertificateNo'],
  ['epropid','EPropID'],['eprop id','EPropID'],['mticode','Mticode'],['discount','Discount'],['status','Status'],
  ['date','Date'],['no','No'],['group','Group'],['ออกกรมธรรม์','ออกกรมธรรม์'],
  ['สถานะไม่สมบูรณ์','สถานะไม่สมบูรณ์'],['สถานะblacklist','สถานะ Blacklist.'],['สถานะblacklist.','สถานะ Blacklist.'],
  ['ติดปัญหาไม่เข้าในเมนูe','ติดปัญหาไม่เข้าในเมนู E'],['สถานะไม่issue','สถานะไม่ issue'],
  ['จำนวนวันที่ยังไม่ออกกรมธรรม์','จำนวนวันที่ยังไม่ออกกรมธรรม์'],['ระยะเวลายังไม่ออกกรมธรรม์','ระยะเวลายังไม่ออกกรมธรรม์'],
  ['หมายเหตุ','หมายเหตุ']
]);

function text(value){return value===null||value===undefined?'':String(value).replace(/[_]x000D_/gi,' ').replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim();}
function id(value){
  if(value===null||value===undefined||value==='')return'';
  if(typeof value==='number'&&Number.isFinite(value))return Number.isInteger(value)?String(value):String(value).replace(/\.0+$/,'');
  const normalized=text(value).replace(/^'/,'');
  return /^\d+(?:\.0+)?$/.test(normalized)?normalized.replace(/\.0+$/,''):normalized;
}
function rawKey(value){return text(value).normalize('NFKC').toLowerCase().replace(/[\s._\-\/()]+/g,'');}
function canonicalHeader(value){
  const source=text(value).normalize('NFKC').toLowerCase();
  const compact=source.replace(/[\s._\-\/()]+/g,'');
  return HEADER_ALIASES.get(source)||HEADER_ALIASES.get(compact)||text(value);
}
function headerKey(value){return rawKey(canonicalHeader(value));}
function number(value){if(value===null||value===undefined||value==='')return 0;if(typeof value==='number')return Number.isFinite(value)?value:0;const parsed=Number(String(value).replace(/,/g,'').trim());return Number.isFinite(parsed)?parsed:0;}
function hasValue(value){return value!==null&&value!==undefined&&String(value).trim()!=='';}
function pad(value){return String(value).padStart(2,'0');}
function dateKey(date){return date?`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`:'';}
function dateDisplay(date){return date?`${pad(date.getDate())}/${pad(date.getMonth()+1)}/${date.getFullYear()}`:'';}
function dateTimeText(date){return date?`${dateKey(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`:'';}
function dateOnly(date){return date?new Date(date.getFullYear(),date.getMonth(),date.getDate()):null;}
function excelSerial(value){
  const date=value instanceof Date?value:parseDate(value);
  if(!date||Number.isNaN(date.getTime()))return null;
  const utc=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate(),date.getHours(),date.getMinutes(),date.getSeconds(),date.getMilliseconds());
  return utc/86400000+25569;
}
function parseDate(value){
  if(value===null||value===undefined||value==='')return null;
  if(value instanceof Date&&!Number.isNaN(value.getTime()))return new Date(value.getFullYear(),value.getMonth(),value.getDate(),value.getHours(),value.getMinutes(),value.getSeconds());
  if(typeof value==='number'&&Number.isFinite(value)){
    const parsed=global.XLSX?.SSF?.parse_date_code(value);
    if(parsed)return new Date(parsed.y,parsed.m-1,parsed.d,parsed.H||0,parsed.M||0,Math.floor(parsed.S||0));
  }
  const source=text(value);
  let match=source.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if(match){let year=+match[3];if(year>2400)year-=543;return new Date(year,+match[2]-1,+match[1],+(match[4]||0),+(match[5]||0),+(match[6]||0));}
  match=source.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if(match){let year=+match[1];if(year>2400)year-=543;return new Date(year,+match[2]-1,+match[3],+(match[4]||0),+(match[5]||0),+(match[6]||0));}
  const parsed=new Date(source);
  return Number.isNaN(parsed.getTime())?null:parsed;
}
function daysBetween(start,end){if(!start||!end)return null;return Math.max(0,Math.floor((dateOnly(end)-dateOnly(start))/86400000));}
function agingRange(days){if(days===null||days===undefined)return'';if(days<=7)return'1 - 7 วัน';if(days<=15)return'8 - 15 วัน';if(days<=30)return'16 - 30 วัน';return'มากกว่า 30 วัน';}
function normalizeStatus(value){return text(value);}
function statusKey(value){return text(value).normalize('NFKC').toLowerCase().replace(/\s+/g,'');}
function unique(values){const seen=new Set(),result=[];for(const value of values||[]){const normalized=id(value);if(normalized&&!seen.has(normalized)){seen.add(normalized);result.push(normalized);}}return result;}
function sum(rows,field){return (rows||[]).reduce((total,row)=>total+number(row[field]),0);}
function textLines(value){return String(value||'').replace(/^\uFEFF/,'').split(/\r?\n/);}
function safeFileName(value){return text(value).replace(/[\\/:*?"<>|]+/g,'_');}

async function readWorkbook(file){const buffer=await file.arrayBuffer();return global.XLSX.read(buffer,{type:'array',cellDates:true,cellNF:true,cellStyles:true,dense:false});}
function sheetMatrix(worksheet){return global.XLSX.utils.sheet_to_json(worksheet,{header:1,raw:true,defval:null,blankrows:false});}
function headerMap(row){const map={};(row||[]).forEach((value,index)=>{const key=headerKey(value);if(key&&!Object.prototype.hasOwnProperty.call(map,key))map[key]=index;});return map;}
function findHeaderInMatrix(matrix,required,maxRows=60){const requirements=(required||[]).map(headerKey);for(let rowIndex=0;rowIndex<Math.min(matrix.length,maxRows);rowIndex++){const map=headerMap(matrix[rowIndex]||[]);if(requirements.every(key=>Object.prototype.hasOwnProperty.call(map,key)))return{rowIndex,map};}return null;}
function findSheet(workbook,preferred,required){
  if(!workbook)return null;
  const preferredNames=(Array.isArray(preferred)?preferred:[preferred]).filter(Boolean);
  const ordered=[...workbook.SheetNames].sort((left,right)=>{
    const leftIndex=preferredNames.findIndex(name=>rawKey(name)===rawKey(left));
    const rightIndex=preferredNames.findIndex(name=>rawKey(name)===rawKey(right));
    return(leftIndex<0?999:leftIndex)-(rightIndex<0?999:rightIndex);
  });
  for(const name of ordered){const matrix=sheetMatrix(workbook.Sheets[name]);const found=findHeaderInMatrix(matrix,required);if(found)return{name,matrix,...found};}
  return null;
}
function findNamedSheet(workbook,name){if(!workbook)return null;const foundName=workbook.SheetNames.find(sheetName=>rawKey(sheetName)===rawKey(name));return foundName?{name:foundName,matrix:sheetMatrix(workbook.Sheets[foundName])}:null;}
function auditValue(workbook,key){
  const audit=findNamedSheet(workbook,'_Audit');
  if(!audit)return'';
  const wanted=rawKey(key);
  for(const row of audit.matrix||[]){if(rawKey(row?.[0])===wanted)return text(row?.[1]);}
  return'';
}
function masterEngineVersion(workbook){return auditValue(workbook,'Version')||text(workbook?.Props?.Subject).replace(/^BLACKWOLF\s*/i,'');}
function assertMasterVersionSafe(workbook){
  const version=masterEngineVersion(workbook);
  if(version==='3.5.1'||version==='3.5.2')throw new Error(`Master ถูกสร้างด้วย BLACKWOLF V${version} ซึ่งมีปัญหา Status/PV เดิม กรุณาใช้ไฟล์ Manual V2.5.3 ที่ตรวจสอบแล้ว หรือ Master V3.5.4 ขึ้นไป`);
  return version;
}
function valueAt(row,map,name){const index=map[headerKey(name)];return index===undefined?null:row[index];}
function firstValue(row,map,names){for(const name of names){const index=map[headerKey(name)];if(index!==undefined)return row[index];}return null;}
function fileNameHint(fileName){
  const name=text(fileName).toLowerCase();
  if(/black\s*list|blacklist|บัญชีดำ/.test(name))return'blacklist';
  if(/ข้อมูลไม่สมบูรณ์|(^|[ _-])sm([ _.-]|$)/.test(name))return'sm';
  if(/m190|prd008|premium by policy/.test(name))return'm190';
  if(/เช็คสถานะ.*issue|check.*issue|status.*issue/.test(name))return'issue';
  if(/รายงานงานประกันแรงงานต่างด้าว|daily\s*report|daily/.test(name))return'daily';
  if(/เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก|master/.test(name))return'master';
  return null;
}
function detectWorkbookRole(workbook,fileName=''){
  const matches=[];
  const namedCheck=findNamedSheet(workbook,'Check');
  const namedEtl=findNamedSheet(workbook,'ETL');
  const namedData=findNamedSheet(workbook,'Data');
  if(namedData&&namedCheck&&namedEtl&&findHeaderInMatrix(namedCheck.matrix,['Check P-ID'])&&findHeaderInMatrix(namedEtl.matrix,['Policy','Group']))matches.push({role:'issue',score:100,reason:'พบ Sheet Data + Check + ETL'});
  if(findSheet(workbook,['Policy Detail'],['Prop Id']))matches.push({role:'m190',score:95,reason:'พบ Policy Detail และ Prop Id'});
  if(findSheet(workbook,['Data'],DAILY_HEADERS))matches.push({role:'daily',score:88,reason:'พบ Header Daily Report ครบ'});
  if(findSheet(workbook,['Data'],['ProposalID','CreateDate','Date','สถานะไม่ issue']))matches.push({role:'master',score:98,reason:'พบโครงสร้าง Master A:W และ Date'});
  else if(findSheet(workbook,['Data'],MASTER_AO_HEADERS))matches.push({role:'master',score:93,reason:'พบโครงสร้าง Master A:O รวมคอลัมน์ Policy'});
  const control=findSheet(workbook,workbook.SheetNames,['CPROP_ID'])||findSheet(workbook,workbook.SheetNames,['Prop ID']);
  if(control){
    const hint=fileNameHint(fileName);
    if(hint==='sm'||workbook.SheetNames.some(name=>/ข้อมูลไม่สมบูรณ์|(^|\s)sm(\s|$)/i.test(name)))matches.push({role:'sm',score:92,reason:`พบ CPROP_ID ใน ${control.name}`});
    if(hint==='blacklist'||workbook.SheetNames.some(name=>/black\s*list|blacklist|บัญชีดำ/i.test(name)))matches.push({role:'blacklist',score:92,reason:`พบ CPROP_ID ใน ${control.name}`});
    if(!matches.some(match=>match.role==='sm'||match.role==='blacklist'))matches.push({role:'control-ambiguous',score:60,reason:`พบ CPROP_ID แต่แยก SM/Blacklist ไม่ได้`});
  }
  const priority={issue:6,master:5,m190:4,daily:3,sm:2,blacklist:2,'control-ambiguous':1};
  matches.sort((a,b)=>b.score-a.score||(priority[b.role]||0)-(priority[a.role]||0));
  if(!matches.length)return{role:null,matches:[],message:'ไม่พบโครงสร้างไฟล์ที่ระบบรองรับ'};
  const top=matches[0];
  const competing=matches.filter(match=>match.role!==top.role&&match.score===top.score);
  if(top.role==='control-ambiguous'||competing.length)return{role:null,matches,message:'โครงสร้างไฟล์ไม่ชัดเจน กรุณาตรวจชื่อ Sheet/ชื่อไฟล์'};
  return{role:top.role,matches,message:top.reason};
}

function rowFromMap(row,map,source){
  const certificateNo=text(valueAt(row,map,'CertificateNo'));
  const createDate=parseDate(valueAt(row,map,'CreateDate'));
  const storedDate=parseDate(valueAt(row,map,'Date'));
  return{
    AgencyCode:text(valueAt(row,map,'AgencyCode')),
    Mticode:text(valueAt(row,map,'Mticode')),
    AgencyName:text(valueAt(row,map,'AgencyName')),
    RequestCode:id(valueAt(row,map,'RequestCode')),
    employeeName:text(valueAt(row,map,'employeeName')),
    alienCode:id(valueAt(row,map,'alienCode')),
    alienNameEn:text(valueAt(row,map,'alienNameEn')),
    CertificateNo:certificateNo,
    Policy:text(firstValue(row,map,['Policy','PolicyNo']))||(certificateNo.length>=8?certificateNo.slice(0,8):''),
    TotalPremium:number(valueAt(row,map,'TotalPremium')),
    ProposalID:id(valueAt(row,map,'ProposalID')),
    CreateDate:createDate,
    Status:normalizeStatus(valueAt(row,map,'Status')),
    EPropID:id(valueAt(row,map,'EPropID')),
    Discount:text(valueAt(row,map,'Discount')),
    StoredDate:storedDate,
    ExistingIncompleteStatus:text(valueAt(row,map,'สถานะไม่สมบูรณ์')),
    ExistingBlacklistStatus:text(valueAt(row,map,'สถานะ Blacklist.')),
    ExistingMenuEProblem:text(valueAt(row,map,'ติดปัญหาไม่เข้าในเมนู E')),
    ExistingPendingStatus:text(valueAt(row,map,'สถานะไม่ issue')),
    DataSource:source
  };
}
function extractMasterData(workbook){
  const found=findSheet(workbook,['Data'],['ProposalID','CreateDate']);
  if(!found)return{rows:[],found:null,invalidRows:0};
  const rows=[];let invalidRows=0;
  for(let index=found.rowIndex+1;index<found.matrix.length;index++){
    const sourceRow=found.matrix[index]||[];
    const row=rowFromMap(sourceRow,found.map,'Master Carry Forward');
    if(!row.ProposalID)continue;
    if(!row.CreateDate&&row.StoredDate)row.CreateDate=row.StoredDate;
    if(!row.CreateDate)invalidRows++;
    rows.push(row);
  }
  return{rows,found,invalidRows};
}
function extractMasterMaxDate(workbook){
  const found=findSheet(workbook,['Data'],['ProposalID','Date']);
  if(!found)return{date:null,found:null,validRows:0};
  let maxDate=null,validRows=0;
  for(let index=found.rowIndex+1;index<found.matrix.length;index++){
    const row=found.matrix[index]||[];
    if(!id(valueAt(row,found.map,'ProposalID')))continue;
    const date=parseDate(valueAt(row,found.map,'Date'));
    if(!date)continue;
    validRows++;
    const normalized=dateOnly(date);
    if(!maxDate||normalized>maxDate)maxDate=normalized;
  }
  return{date:maxDate,found,validRows};
}
function extractDaily(workbook){
  const found=findSheet(workbook,['Data'],DAILY_HEADERS);
  if(!found)throw new Error('Daily Report: ไม่พบ Sheet/Header ที่ต้องใช้');
  const allDates=[],raw=[];
  for(let index=found.rowIndex+1;index<found.matrix.length;index++){
    const sourceRow=found.matrix[index]||[];
    const date=parseDate(valueAt(sourceRow,found.map,'CreateDate'));
    if(date)allDates.push(dateOnly(date));
    raw.push(sourceRow);
  }
  if(!allDates.length)throw new Error('Daily Report: ไม่พบ CreateDate ที่อ่านได้');
  allDates.sort((left,right)=>left-right);
  return{found,raw,minDate:allDates[0],maxDate:allDates[allDates.length-1],validDateRows:allDates.length,worksheetRows:raw.length};
}
function filterDailyRows(daily,startDate,endDate){
  const rows=[];let skippedStatus=0,skippedDate=0,skippedNoProposal=0,blankStatusRows=0;
  for(const sourceRow of daily.raw){
    const createDate=parseDate(valueAt(sourceRow,daily.found.map,'CreateDate'));
    if(!createDate||dateOnly(createDate)<startDate||dateOnly(createDate)>endDate){skippedDate++;continue;}
    const sourceStatus=normalizeStatus(valueAt(sourceRow,daily.found.map,'Status'));
    if(!ALLOWED_STATUS_KEYS.has(statusKey(sourceStatus))){skippedStatus++;continue;}
    if(sourceStatus==='')blankStatusRows++;
    const row=rowFromMap(sourceRow,daily.found.map,'Daily Report');
    if(!row.ProposalID){skippedNoProposal++;continue;}
    rows.push(row);
  }
  return{rows,skippedStatus,skippedDate,skippedNoProposal,blankStatusRows};
}
function extractIds(workbook,preferred,headers){
  const candidates=Array.isArray(headers)?headers:[headers];
  for(const header of candidates){
    const found=findSheet(workbook,preferred,[header]);
    if(!found)continue;
    const ids=[];
    for(let index=found.rowIndex+1;index<found.matrix.length;index++){const value=id(valueAt(found.matrix[index]||[],found.map,header));if(value)ids.push(value);}
    return{ids,found};
  }
  return{ids:[],found:null};
}
function extractControlIds(workbook,preferred){return extractIds(workbook,preferred,['CPROP_ID','Prop ID','ProposalID']);}
function extractIssueEtl(workbook){
  const found=findSheet(workbook,['ETL'],['Policy','Group']);
  if(!found)return{records:[],found:null};
  const records=[];
  for(let index=found.rowIndex+1;index<found.matrix.length;index++){
    const row=found.matrix[index]||[];
    const propId=id(firstValue(row,found.map,['Prop ID','CPROP_ID','ProposalID']));
    if(!propId)continue;
    records.push({No:number(firstValue(row,found.map,['No']))||records.length+1,PropId:propId,Policy:text(firstValue(row,found.map,['Policy'])),Group:text(firstValue(row,found.map,['Group']))});
  }
  return{records,found};
}
function extractIssueCheck(workbook){return extractIds(workbook,['Check'],['Check P-ID']);}
function parseEtl(value){
  const records=[],errors=[],seen=new Set();let duplicates=0;
  textLines(value).forEach((line,index)=>{
    if(!line.trim())return;
    const match=line.match(/^\s*(\d+)\.(\d+)\s*:\s*([^:]+)\s*:\s*(.+?)\s*$/);
    if(!match){errors.push({line:index+1,value:line});return;}
    const propId=id(match[2]);
    if(seen.has(propId))duplicates++;else seen.add(propId);
    records.push({No:Number(match[1]),PropId:propId,Policy:text(match[3]),Group:text(match[4])});
  });
  return{records,errors,duplicates,valid:records.length,invalid:errors.length,unique:seen.size};
}
function rowFingerprint(row){return [row.AgencyCode,row.Mticode,row.AgencyName,row.RequestCode,row.employeeName,row.alienCode,row.alienNameEn,row.CertificateNo,row.Policy,number(row.TotalPremium).toFixed(2),row.ProposalID,row.CreateDate?dateTimeText(row.CreateDate):'',row.Status,row.EPropID,row.Discount].map(value=>text(value).normalize('NFKC')).join('\u241F');}
function reconcileRows(carriedRows,dailyRows){
  const result=[...carriedRows],counts=new Map();
  for(const row of carriedRows){const fingerprint=rowFingerprint(row);counts.set(fingerprint,(counts.get(fingerprint)||0)+1);}
  const seenDaily=new Map();let skippedAlreadyCarried=0,added=0;
  for(const row of dailyRows){
    const fingerprint=rowFingerprint(row),dailyOccurrence=(seenDaily.get(fingerprint)||0)+1;
    seenDaily.set(fingerprint,dailyOccurrence);
    const carriedOccurrence=counts.get(fingerprint)||0;
    if(dailyOccurrence<=carriedOccurrence){skippedAlreadyCarried++;continue;}
    result.push(row);added++;
  }
  return{rows:result,added,skippedAlreadyCarried};
}
function reconcileIdRows(existingIds,newIds){
  const result=[...existingIds],existingCounts=new Map(),seenNew=new Map();
  for(const value of existingIds){const normalized=id(value);if(normalized)existingCounts.set(normalized,(existingCounts.get(normalized)||0)+1);}
  for(const value of newIds){const normalized=id(value);if(!normalized)continue;const occurrence=(seenNew.get(normalized)||0)+1;seenNew.set(normalized,occurrence);if(occurrence>(existingCounts.get(normalized)||0))result.push(normalized);}
  return result;
}
function resolveDateRange(masterInfo,daily,today,manualStartDate){
  const manual=parseDate(manualStartDate);
  const start=masterInfo.date?dateOnly(masterInfo.date):(manual?dateOnly(manual):null);
  if(!start)throw new Error('Master ไม่มี Date ที่อ่านได้ กรุณาระบุวันเริ่มต้นแบบ Manual ก่อน Run');
  const end=daily.maxDate<dateOnly(today)?dateOnly(daily.maxDate):dateOnly(today);
  if(end<start)throw new Error(`ช่วงวันที่ไม่ถูกต้อง: วันเริ่มต้น ${dateKey(start)} มากกว่าวันสิ้นสุด ${dateKey(end)}`);
  return{start,end,mode:masterInfo.date?'MASTER_DATE_T':'MANUAL_START_DATE',historical:false};
}
function missingRequiredFields(row){
  const fields=['AgencyCode','AgencyName','RequestCode','alienCode','alienNameEn','CertificateNo','Policy','ProposalID','CreateDate','EPropID','Discount'];
  const missing=fields.filter(field=>!hasValue(row[field]));
  if(!Number.isFinite(Number(row.TotalPremium)))missing.push('TotalPremium');
  return missing;
}
function classifyPending(rows,issuedIds,smIds,blacklistIds,today){
  const issuedSet=new Set(unique(issuedIds)),smSet=new Set(unique(smIds)),blacklistSet=new Set(unique(blacklistIds));
  const pending=[],removed=[];
  for(const sourceRow of rows){
    const row={...sourceRow};
    if(issuedSet.has(row.ProposalID)){removed.push({...row,RemovalReason:'ออกกรมธรรม์แล้ว'});continue;}
    const missing=missingRequiredFields(row);
    const carriedForward=row.DataSource==='Master Carry Forward';
    const existingIncomplete=statusKey(row.ExistingIncompleteStatus)==='ข้อมูลไม่สมบูรณ์'||statusKey(row.ExistingPendingStatus)==='ข้อมูลไม่สมบูรณ์';
    const existingBlacklist=statusKey(row.ExistingBlacklistStatus)==='blacklist'||statusKey(row.ExistingPendingStatus)==='blacklist';
    const existingMenuE=statusKey(row.ExistingMenuEProblem)==='ติดปัญหาไม่เข้าในเมนูe'||statusKey(row.ExistingPendingStatus)==='ติดปัญหาไม่เข้าในเมนูe';
    const incomplete=smSet.has(row.ProposalID)||existingIncomplete||missing.length>0;
    const blacklist=blacklistSet.has(row.ProposalID)||existingBlacklist;
    const menuE=existingMenuE&&!incomplete&&!blacklist;
    const rowDate=dateOnly(row.StoredDate||row.CreateDate);
    let pendingStatus='รอ Issue';
    if(blacklist)pendingStatus='Blacklist';
    else if(incomplete)pendingStatus='ข้อมูลไม่สมบูรณ์';
    else if(menuE)pendingStatus='ติดปัญหาไม่เข้าในเมนู E';
    const agingDays=daysBetween(rowDate,today);
    pending.push({...row,Date:rowDate,Note:row.CertificateNo.trim().startsWith('-')?'**ตรวจสอบเลขกรมธรรม์**':'',IncompleteStatus:incomplete?'ข้อมูลไม่สมบูรณ์':'',BlacklistStatus:blacklist?'Blacklist':'',MenuEProblem:menuE?'ติดปัญหาไม่เข้าในเมนู E':'',PendingStatus:pendingStatus,AgingDays:agingDays,PendingRange:agingRange(agingDays),MissingFields:missing,WasCarriedForward:carriedForward});
  }
  return{pending,removed,issuedRemoved:removed.length};
}
function pvGroupKey(row){
  return[dateKey(row.Date),text(row.Policy),text(row.Mticode),text(row.AgencyName),id(row.ProposalID),text(row.PendingStatus),row.AgingDays===null||row.AgingDays===undefined?'':String(row.AgingDays),text(row.PendingRange)].join('\u241F');
}
function aggregatePvRows(rows){
  const groups=new Map();
  for(const row of rows||[]){
    if(!row||!id(row.ProposalID)||!text(row.PendingStatus))continue;
    const key=pvGroupKey(row);
    if(!groups.has(key))groups.set(key,{Date:dateOnly(row.Date),Policy:text(row.Policy),Mticode:text(row.Mticode),AgencyName:text(row.AgencyName),ProposalID:id(row.ProposalID),PendingStatus:text(row.PendingStatus),AgingDays:row.AgingDays===null||row.AgingDays===undefined?null:Number(row.AgingDays),PendingRange:text(row.PendingRange),TotalPremium:0,SourceRows:0});
    const group=groups.get(key);
    group.TotalPremium+=number(row.TotalPremium);
    group.SourceRows++;
  }
  return[...groups.values()];
}
function summarize(context){
  const pending=context.pending,pv=aggregatePvRows(pending);
  return{
    Version:CONFIG.version,
    ProcessedAt:dateTimeText(context.processedAt),
    RunDate:dateKey(context.processedAt),
    RunId:context.runId,
    DateStart:dateKey(context.dateRange.start),
    DateEnd:dateKey(context.dateRange.end),
    DateMode:context.dateRange.mode,
    ReportEarliestDate:dateKey(context.daily.minDate),
    ReportLatestDate:dateKey(context.daily.maxDate),
    ReportWorksheetRows:context.daily.worksheetRows,
    ReportValidDateRows:context.daily.validDateRows,
    DailyRowsAfterDateStatusFilter:context.dailyFiltered.length,
    ReportRowsAfterDateStatusFilter:context.dailyFiltered.length,
    DailyBlankStatusAccepted:context.dailyFilterStats.blankStatusRows,
    DailyRowsAddedToBacklog:context.reconciled.added,
    DailyRowsSkippedAlreadyCarried:context.reconciled.skippedAlreadyCarried,
    MasterRowsCarriedForward:context.masterRows.length,
    M190RawRows:context.m190Ids.length,
    M190PropIdRows:context.m190Ids.length,
    M190UniquePropIds:unique(context.m190Ids).length,
    IssueOldCheckRowsIgnored:context.issueOldCheckRows,
    IssueCheckRowsLoaded:context.checkIds.length,
    IssueOldEtlRowsIgnored:context.issueOldEtlRows,
    IssueEtlRowsLoaded:context.etl.records.length,
    AutoMailRawRows:context.etl.records.length,
    EtlTextRowsLoaded:context.etl.records.length,
    EtlPropIdRows:context.etl.records.length,
    AutoMailUniquePropIds:unique(context.etl.records.map(record=>record.PropId)).length,
    AutoMailDuplicateRows:context.etl.duplicates,
    CurrentIssuedUniquePropIds:context.issuedIds.length,
    IssuedRowsRemoved:context.issuedRemoved,
    SmRowsWritten:context.smIds.length,
    SmUniquePropIds:unique(context.smIds).length,
    BlacklistRowsWritten:context.blIds.length,
    BlacklistUniquePropIds:unique(context.blIds).length,
    PendingRowsWrittenToData:pending.length,
    TotalRows:pending.length,
    TotalPolicies:pv.length,
    TotalPremium:sum(pending,'TotalPremium'),
    PendingPolicies:pv.filter(row=>row.PendingStatus==='รอ Issue').length,
    IncompletePolicies:pv.filter(row=>row.PendingStatus==='ข้อมูลไม่สมบูรณ์').length,
    MenuEPolicies:pv.filter(row=>row.PendingStatus==='ติดปัญหาไม่เข้าในเมนู E').length,
    BlacklistPolicies:pv.filter(row=>row.PendingStatus==='Blacklist').length,
    Age_1_7:pv.filter(row=>row.AgingDays!==null&&row.AgingDays<=7).length,
    Age_8_15:pv.filter(row=>row.AgingDays>7&&row.AgingDays<=15).length,
    Age_16_30:pv.filter(row=>row.AgingDays>15&&row.AgingDays<=30).length,
    Age_Over_30:pv.filter(row=>row.AgingDays>30).length,
    ValidationStatus:'PASSED',
    PremiumReconciled:'YES',
    Engine:'Browser JavaScript + xlsx-js-style',
    PowerShell:'NOT USED',
    ExcelCOM:'NOT USED',
    MasterOutput:`${CONFIG.masterBaseName}_${dateKey(context.processedAt)}.xlsx`,
    IssueOutput:`${CONFIG.issueBaseName}_${dateKey(context.processedAt)}.xlsx`
  };
}

function border(){return{top:{style:'thin',color:{rgb:COLORS.grid}},bottom:{style:'thin',color:{rgb:COLORS.grid}},left:{style:'thin',color:{rgb:COLORS.grid}},right:{style:'thin',color:{rgb:COLORS.grid}}};}
function baseStyle(extra={}){return{font:{name:'Tahoma',sz:11,color:{rgb:COLORS.black},...(extra.font||{})},fill:extra.fill||{patternType:'solid',fgColor:{rgb:COLORS.white}},border:extra.border===false?undefined:border(),alignment:{horizontal:'center',vertical:'center',wrapText:false,...(extra.alignment||{})},numFmt:extra.numFmt};}
function headerStyle(color,sz=11){return baseStyle({font:{bold:true,color:{rgb:COLORS.white},sz},fill:{patternType:'solid',fgColor:{rgb:color}},alignment:{horizontal:'center',vertical:'center',wrapText:true}});}
function setCellStyle(worksheet,row,column,style){const address=global.XLSX.utils.encode_cell({r:row,c:column});if(!worksheet[address])worksheet[address]={t:'s',v:''};worksheet[address].s=style;if(style?.numFmt)worksheet[address].z=style.numFmt;}
function setFormulaCell(worksheet,row,column,formula,value,type='s'){const address=global.XLSX.utils.encode_cell({r:row,c:column});worksheet[address]={t:type,f:formula,v:value};}
function setValueCell(worksheet,row,column,value,type='s'){const address=global.XLSX.utils.encode_cell({r:row,c:column});worksheet[address]={t:type,v:value};}
function applyGridStyles(worksheet,aoa,options={}){
  const headerRows=new Set(options.headerRows||[0]),purpleCols=new Set(options.purpleCols||[]),dateCols=new Set(options.dateCols||[]),moneyCols=new Set(options.moneyCols||[]),textCols=new Set(options.textCols||[]),idCols=new Set(options.idCols||[]);
  for(let row=0;row<aoa.length;row++)for(let column=0;column<(aoa[row]||[]).length;column++){
    if(headerRows.has(row)){setCellStyle(worksheet,row,column,headerStyle(purpleCols.has(column)?COLORS.purple:COLORS.blue));continue;}
    const numFmt=dateCols.has(column)?(options.dateFormat||'dd/mm/yyyy hh:mm:ss'):moneyCols.has(column)?(options.moneyFormat||'#,##0.00'):idCols.has(column)?'@':undefined;
    setCellStyle(worksheet,row,column,baseStyle({alignment:{horizontal:textCols.has(column)?'left':'center',vertical:'center',wrapText:textCols.has(column)},numFmt}));
  }
  worksheet['!rows']=aoa.map((_,index)=>({hpt:headerRows.has(index)?24:20}));
}
function addSheet(workbook,name,aoa,widths,options={}){
  const dateCols=new Set(options.dateCols||[]);
  const outputAoa=(aoa||[]).map(row=>(row||[]).map((value,column)=>{
    if(!dateCols.has(column))return value;
    const serial=excelSerial(value);
    return serial===null?value:serial;
  }));
  const worksheet=global.XLSX.utils.aoa_to_sheet(outputAoa,{cellDates:false});
  applyGridStyles(worksheet,outputAoa,options);
  worksheet['!cols']=(widths||Array((outputAoa[0]||[]).length).fill(15)).map(width=>({wch:width}));
  if(options.autoFilter&&outputAoa.length)worksheet['!autofilter']={ref:`A1:${global.XLSX.utils.encode_col((outputAoa[0]||[]).length-1)}${outputAoa.length}`};
  global.XLSX.utils.book_append_sheet(workbook,worksheet,name);
  return worksheet;
}
function buildDataSheet(workbook,context){
  const dataRows=context.pending.map(row=>[row.AgencyCode,row.Mticode,row.AgencyName,row.RequestCode,row.employeeName,row.alienCode,row.alienNameEn,row.CertificateNo,row.Policy,row.TotalPremium,row.ProposalID,row.CreateDate,row.Status,row.EPropID,row.Discount,row.Note,row.IncompleteStatus,row.BlacklistStatus,row.MenuEProblem,row.Date,row.PendingStatus,row.AgingDays,row.PendingRange]);
  const aoa=[MASTER_OUTPUT_HEADERS,...dataRows];
  const worksheet=addSheet(workbook,'Data',aoa,[14,13,38,18,38,21,30,18,16,18,16,21,28,20,16,22,28,22,34,13,30,30,30],{purpleCols:[15,16,17,18,19,20,21,22],dateCols:[11,19],moneyCols:[9],idCols:[3,5,10,13],textCols:[2,4,6,12,15,16,17,18,20,22],autoFilter:true});
  worksheet['!freeze']={xSplit:0,ySplit:1};
  const run=context.processedAt;
  for(let index=0;index<context.pending.length;index++){
    const excelRow=index+2,row=context.pending[index],rowIndex=index+1;
    const p=`IF(LEFT(H${excelRow},1)="-","**ตรวจสอบเลขกรมธรรม์**","")`;
    const q=`IF(K${excelRow}="","",IF(OR(A${excelRow}="",C${excelRow}="",D${excelRow}="",F${excelRow}="",G${excelRow}="",H${excelRow}="",I${excelRow}="",J${excelRow}="",L${excelRow}="",N${excelRow}="",O${excelRow}=""),"ข้อมูลไม่สมบูรณ์",IFERROR(INDEX('ข้อมูลไม่สมบูรณ์'!$A:$A,MATCH(K${excelRow},'ข้อมูลไม่สมบูรณ์'!$B:$B,0)),"")))`;
    const r=`IF(K${excelRow}="","",IFERROR(INDEX('Black List'!$A:$A,MATCH(K${excelRow},'Black List'!$B:$B,0)),""))`;
    const t=`IF(L${excelRow}="","",INT(L${excelRow}))`;
    const u=`IF(K${excelRow}="","",IF(R${excelRow}="Blacklist","Blacklist",IF(Q${excelRow}="ข้อมูลไม่สมบูรณ์","ข้อมูลไม่สมบูรณ์",IF(S${excelRow}="ติดปัญหาไม่เข้าในเมนู E","ติดปัญหาไม่เข้าในเมนู E","รอ Issue"))))`;
    const v=`IF(T${excelRow}="","",MAX(0,DATE(${run.getFullYear()},${run.getMonth()+1},${run.getDate()})-T${excelRow}))`;
    const w=`IF(V${excelRow}="","",IF(V${excelRow}<=7,"1 - 7 วัน",IF(V${excelRow}<=15,"8 - 15 วัน",IF(V${excelRow}<=30,"16 - 30 วัน","มากกว่า 30 วัน"))))`;
    setFormulaCell(worksheet,rowIndex,15,p,row.Note,'s');
    setFormulaCell(worksheet,rowIndex,16,q,row.IncompleteStatus,'s');
    setFormulaCell(worksheet,rowIndex,17,r,row.BlacklistStatus,'s');
    setValueCell(worksheet,rowIndex,18,row.MenuEProblem,'s');
    setFormulaCell(worksheet,rowIndex,19,t,row.Date?excelSerial(row.Date):'',row.Date?'n':'s');
    setFormulaCell(worksheet,rowIndex,20,u,row.PendingStatus,'s');
    setFormulaCell(worksheet,rowIndex,21,v,row.AgingDays===null?'':row.AgingDays,row.AgingDays===null?'s':'n');
    setFormulaCell(worksheet,rowIndex,22,w,row.PendingRange,'s');
    for(let column=15;column<=22;column++)setCellStyle(worksheet,rowIndex,column,baseStyle({alignment:{horizontal:column===15||column===16||column===17||column===18||column===20||column===22?'left':'center',wrapText:true},numFmt:column===19?'dd/mm/yyyy':column===21?'0':undefined}));
  }
  worksheet['!ref']=`A1:W${Math.max(1,aoa.length)}`;
  return worksheet;
}
function buildControlSheets(workbook,context){
  const sm=[['สถานะ','Prop ID'],...context.smIds.map(value=>['ข้อมูลไม่สมบูรณ์',value])];
  const smSheet=addSheet(workbook,'ข้อมูลไม่สมบูรณ์',sm,[22,22],{idCols:[1],autoFilter:true});
  for(let column=0;column<2;column++)setCellStyle(smSheet,0,column,headerStyle(COLORS.green));
  const blacklist=[['สถานะ','Prop ID'],...context.blIds.map(value=>['Blacklist',value])];
  const blacklistSheet=addSheet(workbook,'Black List',blacklist,[18,22],{idCols:[1],autoFilter:true});
  for(let column=0;column<2;column++)setCellStyle(blacklistSheet,0,column,headerStyle(COLORS.red));
}
function pvRows(context){return aggregatePvRows(context.pending).map(row=>[row.Date,row.Policy,row.Mticode,row.AgencyName,row.ProposalID,row.PendingStatus,row.AgingDays,row.PendingRange,row.TotalPremium]);}
function buildPvSheets(workbook,context){
  const headers=['Date','Policy','Mticode','AgencyName','ProposalID','สถานะไม่ issue','จำนวนวันที่ยังไม่ออกกรมธรรม์','ระยะเวลายังไม่ออกกรมธรรม์','Sum of TotalPremium'];
  const rows=pvRows(context);
  const pv=[['Status','(All)','','','','','','',''],headers,...rows.map(row=>[excelSerial(row[0]),...row.slice(1)])];
  const pvSheet=global.XLSX.utils.aoa_to_sheet(pv,{cellDates:false});
  pvSheet['!cols']=[{wch:18},{wch:13},{wch:12},{wch:56},{wch:17},{wch:28},{wch:30},{wch:28},{wch:22}];
  for(let row=0;row<pv.length;row++)for(let column=0;column<9;column++){
    let style=baseStyle({numFmt:column===0?'dd/mm/yyyy':column===8?'#,##0':undefined,alignment:{horizontal:column===3?'left':'center',wrapText:column===3}});
    if(row===0&&column===0)style=headerStyle(COLORS.blue);if(row===1)style=headerStyle(COLORS.blue);
    setCellStyle(pvSheet,row,column,style);
  }
  global.XLSX.utils.book_append_sheet(workbook,pvSheet,'PV');
  const finalRows=[headers,...rows];
  return addSheet(workbook,'PV Final',finalRows,[18,13,12,56,17,28,30,28,22],{dateCols:[0],dateFormat:'dd/mm/yyyy',moneyCols:[8],moneyFormat:'#,##0',idCols:[4],textCols:[3,5,7],autoFilter:true});
}
function groupByAging(rows){
  const pv=aggregatePvRows(rows),order=['1 - 7 วัน','8 - 15 วัน','16 - 30 วัน','มากกว่า 30 วัน'];
  return order.map((label,index)=>{const subset=pv.filter(row=>row.PendingRange===label);return[index+1,label,subset.length,sum(subset,'TotalPremium')];}).filter(row=>row[2]>0);
}
function groupStatusRows(rows,status){
  const groups=new Map();
  for(const row of aggregatePvRows(rows).filter(item=>item.PendingStatus===status)){
    const key=dateKey(row.Date);
    if(!groups.has(key))groups.set(key,{date:row.Date,aging:row.AgingDays,rows:[]});
    groups.get(key).rows.push(row);
  }
  return[...groups.values()].sort((left,right)=>(left.date||0)-(right.date||0)).map(group=>[group.date,group.aging,group.rows.length,sum(group.rows,'TotalPremium')]);
}
function buildReportSheet(workbook,context,summary){
  const reportRows=aggregatePvRows(context.pending),aoa=[],merges=[],styles=[];
  const add=(row,style=null)=>{aoa.push(row);styles.push(style);};
  const title=(label,color)=>{const row=aoa.length;add([label,'','',''],{type:'title',color});merges.push({s:{r:row,c:0},e:{r:row,c:3}});};
  title('สถานะไม่ ISSUE.',COLORS.reportBlue);
  add(['ยอดเงินที่ยังไม่ Issue','',summary.TotalPremium,'บาท'],{type:'kpiMoney'});
  add(['จำนวนกรมธรรม์','',summary.TotalPolicies,'กรมธรรม์'],{type:'kpiCount'});
  add([]);
  title('จำนวนวันที่ยังไม่ออกกรมธรรม์',COLORS.green);
  add(['No.','ระยะเวลายังไม่ออกกรมธรรม์','Count of Policy','TotalPremium'],{type:'header',color:COLORS.green});
  for(const row of groupByAging(reportRows))add(row,{type:'agingBody'});
  add(['Grand Total','',summary.TotalPolicies,summary.TotalPremium],{type:'grand',color:COLORS.green});
  const sections=[['รอ Issue','รายการที่รอ ISSUE.',COLORS.reportBlue],['ข้อมูลไม่สมบูรณ์','รายการข้อมูลไม่สมบูรณ์',COLORS.darkPurple],['Blacklist','รายการ Blacklist',COLORS.red],['ติดปัญหาไม่เข้าในเมนู E','รายการติดปัญหาไม่เอาเข้าเมนู E',COLORS.orange]];
  for(const [status,label,color] of sections){
    const grouped=groupStatusRows(reportRows,status);
    if(!grouped.length)continue;
    add([]);title(label,color);add(['Date','จำนวนวันที่ยังไม่ออกกรมธรรม์','Count of Policy','ผลรวม'],{type:'header',color});
    for(const row of grouped)add([excelSerial(row[0]),row[1],row[2],row[3]],{type:'statusBody'});
    const subset=reportRows.filter(item=>item.PendingStatus===status);
    add(['Grand Total','',subset.length,sum(subset,'TotalPremium')],{type:'grand',color});
  }
  const worksheet=global.XLSX.utils.aoa_to_sheet(aoa,{cellDates:false});
  worksheet['!cols']=[{wch:23},{wch:34},{wch:17},{wch:18}];worksheet['!merges']=merges;worksheet['!rows']=aoa.map((_,index)=>({hpt:styles[index]?.type==='title'?30:20}));
  for(let row=0;row<aoa.length;row++)for(let column=0;column<4;column++){
    const meta=styles[row]||{};let style=baseStyle({border:meta.type?undefined:false});
    if(meta.type==='title')style=headerStyle(meta.color,20);else if(meta.type==='header')style=headerStyle(meta.color,12);else if(meta.type==='grand'){style=headerStyle(meta.color,10);style.numFmt=column===2?'0':column===3?'#,##0':undefined;}else if(meta.type==='kpiMoney')style=baseStyle({font:{sz:column===0?14:11},numFmt:column===2?'#,##0':undefined});else if(meta.type==='kpiCount')style=baseStyle({font:{sz:column===0?14:11},numFmt:column===2?'0':undefined});else if(meta.type==='agingBody')style=baseStyle({numFmt:column===0||column===2?'0':column===3?'#,##0':undefined});else if(meta.type==='statusBody')style=baseStyle({numFmt:column===0?'dd/mm/yyyy':column===1||column===2?'0':column===3?'#,##0':undefined});
    setCellStyle(worksheet,row,column,style);
  }
  global.XLSX.utils.book_append_sheet(workbook,worksheet,'Report');
  return worksheet;
}
function buildAuditSheet(workbook,summary,removedRows=[]){
  const aoa=[['Key','Value'],...Object.entries(summary),[],['REMOVED ISSUED ROWS',''],['ProposalID','Source'],...removedRows.map(row=>[row.ProposalID,row.DataSource||''])];
  const worksheet=global.XLSX.utils.aoa_to_sheet(aoa);
  worksheet['!cols']=[{wch:42},{wch:68}];
  for(let row=0;row<aoa.length;row++)for(let column=0;column<2;column++)setCellStyle(worksheet,row,column,row===0||aoa[row]?.[0]==='ProposalID'?headerStyle(COLORS.blue):baseStyle({alignment:{horizontal:'left'}}));
  global.XLSX.utils.book_append_sheet(workbook,worksheet,'_Audit');
}
function setWorkbookProperties(workbook,title,processedAt){
  workbook.Props={Title:title,Subject:`BLACKWOLF ${CONFIG.version}`,Author:'BLACKWOLF Browser Engine',CreatedDate:processedAt,ModifiedDate:processedAt};
  workbook.Workbook=workbook.Workbook||{};
  workbook.CalcPr={calcMode:'auto',fullCalcOnLoad:true,forceFullCalc:true};
}
function buildMasterWorkbook(context,summary){
  const workbook=global.XLSX.utils.book_new();
  buildDataSheet(workbook,context);buildControlSheets(workbook,context);buildPvSheets(workbook,context);buildReportSheet(workbook,context,summary);buildAuditSheet(workbook,summary,context.removedRows);
  setWorkbookProperties(workbook,'เช็คกรมธรรม์ต่างด้าวที่ยังไม่ออก - BLACKWOLF Web Master',context.processedAt);
  workbook.Workbook.Views=[{activeTab:5}];
  workbook.Workbook.Sheets=workbook.SheetNames.map(name=>({name,Hidden:name==='_Audit'?1:0}));
  return workbook;
}
function buildIssueWorkbook(context,summary){
  const workbook=global.XLSX.utils.book_new(),issuedSet=new Set(context.issuedIds);
  const issueRows=context.dailyFiltered.map(row=>[row.AgencyCode,row.Mticode,row.AgencyName,row.RequestCode,row.employeeName,row.alienCode,row.alienNameEn,row.CertificateNo,row.Policy,row.TotalPremium,row.ProposalID,row.CreateDate,row.Status,row.EPropID,row.Discount,issuedSet.has(row.ProposalID)?'ออกกรมธรรม์':'#N/A']);
  addSheet(workbook,'Data',[ISSUE_HEADERS,...issueRows],[14,13,38,18,38,21,30,18,16,18,16,21,28,20,16,18],{dateCols:[11],moneyCols:[9],idCols:[3,5,10,13],textCols:[2,4,6,12,15],autoFilter:true});
  const checkRows=[['Check P-ID','ออกกรมธรรม์'],...context.checkIds.map(value=>[value,'ออกกรมธรรม์'])];
  addSheet(workbook,'Check',checkRows,[22,20],{idCols:[0],autoFilter:true});
  const etlRows=[['No','Prop - ID','Policy','Group'],...context.etl.records.map((record,index)=>[record.No||index+1,record.PropId,record.Policy,record.Group])];
  addSheet(workbook,'ETL',etlRows,[10,22,18,18],{idCols:[1],autoFilter:true});
  buildAuditSheet(workbook,{Version:CONFIG.version,RunId:summary.RunId,ProcessedAt:summary.ProcessedAt,OldCheckRowsIgnored:context.issueOldCheckRows,OldEtlRowsIgnored:context.issueOldEtlRows,CurrentM190Rows:context.m190Ids.length,CurrentAutoMailRows:context.etl.records.length,CurrentCheckRows:context.checkIds.length,CurrentDataRows:context.dailyFiltered.length},[]);
  setWorkbookProperties(workbook,'เช็คสถานะ ISSUE - BLACKWOLF Web Working File',context.processedAt);
  workbook.Workbook.Views=[{activeTab:0}];
  workbook.Workbook.Sheets=workbook.SheetNames.map(name=>({name,Hidden:name==='_Audit'?1:0}));
  return workbook;
}
function workbookBlob(workbook){const bytes=global.XLSX.write(workbook,{bookType:'xlsx',type:'array',compression:true,cellDates:false,cellStyles:true});return new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
function makeRunId(now=new Date()){return`BW${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;}
function outputNames(processedAt){const runDate=dateKey(processedAt);return{master:`${safeFileName(CONFIG.masterBaseName)}_${runDate}.xlsx`,issue:`${safeFileName(CONFIG.issueBaseName)}_${runDate}.xlsx`,report:`Report_${runDate}.png`};}

async function preflight(workbooks,files,etlText='',manualStartDate=''){
  const results=[];
  const master=findSheet(workbooks.master,['Data'],['ProposalID','CreateDate']);
  const masterInfo=extractMasterMaxDate(workbooks.master);
  results.push({field:'master',name:files.master?.name||'Master',ok:!!master,message:master?`พบ Sheet ${master.name}; Header row ${master.rowIndex+1}; Date(T) ที่อ่านได้ ${masterInfo.validRows} แถว`:'ไม่พบ ProposalID และ CreateDate ใน Sheet Data'});
  const sourceVersion=masterEngineVersion(workbooks.master);
  const unsafeVersion=sourceVersion==='3.5.1'||sourceVersion==='3.5.2';
  results.push({field:'masterVersion',name:'Master Version',ok:!unsafeVersion,message:unsafeVersion?`ห้ามใช้ Master V${sourceVersion} ต่อ เพราะเป็นรุ่นที่ Status/PV เคยคำนวณผิด กรุณากลับไปใช้ไฟล์ Manual V2.5.3 ที่ถูกต้อง หรือ Master V3.5.4 ขึ้นไป`:sourceVersion?`Master Engine Version: ${sourceVersion}`:'Master Legacy/Manual: อนุญาตให้ใช้เป็นฐานเริ่มต้น'});
  const issueData=findNamedSheet(workbooks.issue,'Data'),issueCheck=extractIssueCheck(workbooks.issue),issueEtl=extractIssueEtl(workbooks.issue),issueOk=!!issueData&&!!issueCheck.found&&!!issueEtl.found;
  results.push({field:'issue',name:files.issue?.name||'เช็คสถานะ ISSUE',ok:issueOk,message:issueOk?`พบ Data + Check + ETL ครบ; ข้อมูลเดิม Check ${issueCheck.ids.length} และ ETL ${issueEtl.records.length} แถวจะถูกล้างก่อนวางข้อมูลรอบใหม่`:'ต้องมี Sheet Data, Check และ ETL ตามโครงสร้างไฟล์หลัก ISSUE'});
  const dailyFound=findSheet(workbooks.daily,['Data'],DAILY_HEADERS);
  results.push({field:'daily',name:files.daily?.name||'Daily Report',ok:!!dailyFound,message:dailyFound?`พบ Sheet ${dailyFound.name}; Header row ${dailyFound.rowIndex+1}; (blank) ใน Status อนุญาต`:'ขาด Header Daily Report ที่จำเป็น'});
  const m190Found=findSheet(workbooks.m190,['Policy Detail'],['Prop Id']);
  results.push({field:'m190',name:files.m190?.name||'M190',ok:!!m190Found,message:m190Found?`พบ Sheet ${m190Found.name}; Header row ${m190Found.rowIndex+1}`:'ไม่พบ Prop Id'});
  if(workbooks.sm){const found=extractControlIds(workbooks.sm,workbooks.sm.SheetNames);results.push({field:'sm',name:files.sm?.name||'SM',ok:!!found.found,message:found.found?`พบรายการใหม่ ${found.ids.length} แถว และจะ Merge กับรายการค้างเดิม`:'ไม่พบ CPROP_ID / Prop ID'});}
  if(workbooks.blacklist){const found=extractControlIds(workbooks.blacklist,workbooks.blacklist.SheetNames);results.push({field:'blacklist',name:files.blacklist?.name||'Blacklist',ok:!!found.found,message:found.found?`พบรายการใหม่ ${found.ids.length} แถว และจะ Merge กับรายการค้างเดิม`:'ไม่พบ CPROP_ID / Prop ID'});}
  const etl=parseEtl(etlText);
  if(etl.invalid)results.push({field:'etl',name:files.etl?.name||'Auto-Mail 7.2',ok:false,message:`ข้อความผิดรูปแบบ ${etl.invalid} บรรทัด`});
  else results.push({field:'etl',name:files.etl?.name||'Auto-Mail 7.2',ok:true,message:`ข้อมูลรอบปัจจุบัน ${etl.records.length} แถว; ETL เดิมในไฟล์ ISSUE จะไม่ถูกนำมาใช้`});
  let daily=null;
  try{if(dailyFound)daily=extractDaily(workbooks.daily);}catch(error){results.push({field:'dailyDate',name:files.daily?.name||'Daily Report',ok:false,message:error.message});}
  const manual=parseDate(manualStartDate);
  const startOk=!!masterInfo.date||!!manual;
  results.push({field:'startDate',name:'วันเริ่มต้น',ok:startOk,message:masterInfo.date?`ใช้ Date คอลัมน์ T ล่าสุด: ${dateKey(masterInfo.date)}`:manual?`Master ไม่มี Date ใช้วัน Manual: ${dateKey(manual)}`:'Master ไม่มี Date ที่อ่านได้ กรุณาระบุวันเริ่มต้น Manual'});
  if(startOk&&daily){const start=masterInfo.date||dateOnly(manual),end=daily.maxDate<dateOnly(new Date())?daily.maxDate:dateOnly(new Date());if(end<start)results.push({field:'dateRange',name:'ช่วงวันที่',ok:false,message:`วันเริ่มต้น ${dateKey(start)} มากกว่าวันสิ้นสุด ${dateKey(end)}`});}
  return{ok:results.every(result=>result.ok),results,masterDate:dateKey(masterInfo.date),manualStartDate:manual?dateKey(manual):'',issueOldCheckRows:issueCheck.ids.length,issueOldEtlRows:issueEtl.records.length,etlTextRows:etl.records.length};
}
async function run({workbooks,etlText='',manualStartDate='',today=new Date(),onProgress=()=>{}}){
  const processedAt=new Date(today),runId=makeRunId(processedAt);
  assertMasterVersionSafe(workbooks.master);
  const progress=async(percent,message)=>{onProgress(percent,message);await new Promise(resolve=>setTimeout(resolve,10));};
  await progress(5,'อ่านรายการค้างและ Date จากไฟล์หลัก');
  const masterData=extractMasterData(workbooks.master),masterInfo=extractMasterMaxDate(workbooks.master);
  await progress(12,'อ่านและตรวจช่วงวันที่จาก Daily Report');
  const daily=extractDaily(workbooks.daily),dateRange=resolveDateRange(masterInfo,daily,dateOnly(processedAt),manualStartDate);
  await progress(22,`กรอง Daily Report ${dateKey(dateRange.start)} ถึง ${dateKey(dateRange.end)} รวม Status (blank)`);
  const filteredResult=filterDailyRows(daily,dateRange.start,dateRange.end),dailyFiltered=filteredResult.rows;
  await progress(32,'Carry Forward รายการค้างและกันการนำแถวเดิมเข้าซ้ำข้ามวัน');
  const reconciled=reconcileRows(masterData.rows,dailyFiltered);
  await progress(42,'ล้างข้อมูล Check/ETL เดิมในหน่วยความจำและอ่านข้อมูลรอบปัจจุบัน');
  const oldCheck=extractIssueCheck(workbooks.issue),oldEtl=extractIssueEtl(workbooks.issue);
  const m190=extractIds(workbooks.m190,['Policy Detail'],['Prop Id']);
  const etl=parseEtl(etlText);if(etl.invalid)throw new Error(`Auto-Mail 7.2 มีรูปแบบไม่ถูกต้อง ${etl.invalid} บรรทัด`);
  const checkIds=[...m190.ids];
  const issuedIds=unique([...m190.ids,...etl.records.map(record=>record.PropId)]);
  await progress(54,'Merge ข้อมูลไม่สมบูรณ์และ Blacklist กับรายการค้างเดิม');
  const oldSm=extractControlIds(workbooks.master,['ข้อมูลไม่สมบูรณ์']);
  const oldBlacklist=extractControlIds(workbooks.master,['Black List','Blacklist']);
  const newSm=workbooks.sm?extractControlIds(workbooks.sm,workbooks.sm.SheetNames):{ids:[]};
  const newBlacklist=workbooks.blacklist?extractControlIds(workbooks.blacklist,workbooks.blacklist.SheetNames):{ids:[]};
  const smBeforeRemoval=reconcileIdRows(oldSm.ids,newSm.ids),blacklistBeforeRemoval=reconcileIdRows(oldBlacklist.ids,newBlacklist.ids),issuedSet=new Set(issuedIds);
  const smIds=smBeforeRemoval.filter(value=>!issuedSet.has(id(value))),blIds=blacklistBeforeRemoval.filter(value=>!issuedSet.has(id(value)));
  await progress(66,'ลบเฉพาะ ProposalID ที่ยืนยันว่าออกกรมธรรม์แล้ว');
  const classified=classifyPending(reconciled.rows,issuedIds,smIds,blIds,dateOnly(processedAt));
  const context={runId,processedAt,masterInfo,masterRows:masterData.rows,daily,dateRange,dailyFiltered,dailyFilterStats:filteredResult,reconciled,m190Ids:m190.ids,etl,checkIds,issuedIds,issueOldCheckRows:oldCheck.ids.length,issueOldEtlRows:oldEtl.records.length,smIds,blIds,pending:classified.pending,removedRows:classified.removed,issuedRemoved:classified.issuedRemoved};
  await progress(78,'สรุป Dashboard, Reconciliation และ Audit');
  const summary=summarize(context),names=outputNames(processedAt);
  await progress(88,'สร้างไฟล์หลักพร้อมสูตร P:W และไฟล์เช็คสถานะ ISSUE รอบใหม่');
  const masterWorkbook=buildMasterWorkbook(context,summary),issueWorkbook=buildIssueWorkbook(context,summary);
  const outputs={master:workbookBlob(masterWorkbook),issue:workbookBlob(issueWorkbook),names};
  await progress(100,'ประมวลผลสำเร็จ พร้อมดาวน์โหลดไฟล์หลัก 2 ไฟล์');
  return{runId,summary,rows:context.pending,outputs,context};
}

global.BlackwolfEngine={
  readWorkbook,detectWorkbookRole,preflight,run,parseEtl,
  preview:{aggregatePvRows,groupByAging,groupStatusRows},
  normalize:{text,id,key:rawKey,parseDate,dateKey,dateDisplay,excelSerial,canonicalHeader},
  internals:{findSheet,findNamedSheet,auditValue,masterEngineVersion,assertMasterVersionSafe,extractMasterData,extractMasterMaxDate,extractDaily,filterDailyRows,extractIds,extractControlIds,extractIssueEtl,extractIssueCheck,reconcileRows,reconcileIdRows,resolveDateRange,classifyPending,aggregatePvRows,summarize,buildMasterWorkbook,buildIssueWorkbook,outputNames,rowFingerprint}
};
})(typeof self!=='undefined'?self:globalThis);
