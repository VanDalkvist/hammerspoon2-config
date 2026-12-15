const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),{tmpdir}=require("node:os");
const {DatabaseSync}=require("node:sqlite");
const {readOperationResults,decodePM2Sample}=require("../modules/pm2-status.js");
const {parseEventReceipt}=require("../modules/data-pipes-status/index.js");

test("native read-only SQLite result query uses selected owner env and returns bounded latest records",t=>{
 const home=fs.mkdtempSync(path.join(tmpdir(),"ops-read-"));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 const databasePath=path.join(home,"varc-ops.sqlite"),envFile=path.join(home,".env"),ownerHome=path.join(home,"owner");
 fs.mkdirSync(ownerHome);fs.writeFileSync(envFile,"VARC_OPS_DB_PATH=~/varc-ops.sqlite\nSECRET=private\n",{mode:0o600});fs.writeFileSync(path.join(ownerHome,"credentials.json"),JSON.stringify({schemaVersion:1,envFile}));
 const args={load:require,home,env:{VANYA_ARC_HOME:ownerHome},uid:process.getuid()};
 assert.deepEqual(readOperationResults(args,parseEventReceipt),{collection:null,publication:null});assert.equal(fs.existsSync(databasePath),false);
 const db=new DatabaseSync(databasePath);fs.chmodSync(databasePath,0o600);
 db.exec("PRAGMA user_version=1; CREATE TABLE operation_results(id INTEGER PRIMARY KEY,brick TEXT,operation TEXT,observed_at INTEGER,status TEXT,receipt_json TEXT); CREATE INDEX operation_results_latest ON operation_results(brick,operation,observed_at DESC,id DESC)");
 // Set application_id using the same numeric literal as the public store.
 db.exec("PRAGMA application_id="+0x564f5053);
 const write=(brick,operation,observedAt,status,extra)=>db.prepare("INSERT INTO operation_results(brick,operation,observed_at,status,receipt_json) VALUES(?,?,?,?,?)").run(brick,operation,observedAt,status,JSON.stringify({version:1,job:brick,observedAt,status,...extra}));
 write("telegram-collector","sync",100,"reconciled",{written:7});
 write("telegram-collector","sync",101,"partial",{written:2,failed:1,private:"secret"});
 write("telegram-collector","other",999,"reconciled",{written:999});
 write("knowledge","sync",102,"reconciled",{created:2});
 const expected={collection:{version:1,job:"telegram-collector",observedAt:101,status:"partial",written:2,failed:1},publication:{version:1,job:"knowledge",observedAt:102,status:"reconciled",created:2}};
 assert.deepEqual(readOperationResults(args,parseEventReceipt),expected);
 assert.deepEqual(decodePM2Sample(JSON.stringify({processes:null,operationResults:expected})),{processes:null,operationResults:expected});
 assert.equal(db.prepare("SELECT count(*) AS n FROM operation_results").get().n,4);
 assert.deepEqual(readOperationResults({...args,env:{VARC_OPS_DB_PATH:path.join(home,"missing.sqlite")}},parseEventReceipt),{collection:null,publication:null});
 assert.equal(fs.existsSync(path.join(home,"missing.sqlite")),false);db.close();
});
