const fs=require('fs');
const path=require('path');
const vm=require('vm');
const assert=require('assert');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

const context={};context.window=context;context.self=context;context.globalThis=context;
vm.createContext(context);vm.runInContext(read('config.js'),context,{filename:'config.js'});
assert.equal(context.BLACKWOLF_CONFIG.version,'3.5.4');
assert.equal(context.BLACKWOLF_CONFIG.storageNamespace,'blackwolf.v354');
assert.equal(context.BLACKWOLF_CONFIG.dbName,'blackwolf-v354');
assert.equal(context.BLACKWOLF_CONFIG.retentionDays,4);

const html=read('index.html');
const ids=[...html.matchAll(/\bid=["']([^"']+)/g)].map(match=>match[1]);
assert.equal(ids.length,new Set(ids).size,'duplicate HTML id');
for(const required of ['manualStartDate','downloadCombined','downloadIssue','historyList','guideModal'])assert(ids.includes(required),`missing ${required}`);
for(const required of ['assets/BLACKWOLF_User_Manual_V3.5.4.pdf','assets/quick-guide.png','config.js','engine.js','db.js','app.js'])assert(html.includes(required),`index missing ${required}`);
assert(!html.includes('BLACKWOLF_User_Manual.pdf'));

const resources=[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(match=>match[1]).filter(value=>!/^https?:|^#|^mailto:|^tel:/.test(value));
for(const resource of resources)assert(fs.existsSync(path.join(root,resource)),`missing resource ${resource}`);
const styles=read('styles.css');
for(const match of styles.matchAll(/@import\s+url\(["']?([^"')]+)/g))assert(fs.existsSync(path.join(root,match[1])),`missing CSS ${match[1]}`);

assert(!fs.existsSync(path.join(root,'inline-worker-source.js')),'duplicate inline worker still exists');
const worker=read('worker.js');
assert(worker.includes("importScripts('config.js','vendor/xlsx-js-style.min.js','engine.js')"));
assert(!worker.includes('function classifyPending'),'worker contains duplicated business logic');
assert.equal((read('engine.js').match(/global\.BlackwolfEngine\s*=/g)||[]).length,1,'engine export count');
assert.equal(read('VERSION.txt').trim(),'3.5.4');

console.log('PASS release.test.cjs',resources.length,'resources',ids.length,'HTML ids');
