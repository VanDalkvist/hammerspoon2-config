#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const mode=process.argv[2]||"status";
if(!["status","plan"].includes(mode)){
  console.error("Startup policy is owned by harness-settings. The one-time dump recovery command has been retired. Run status; existing processes are preserved.");
  process.exitCode=1;
}else{
  const target=path.join(os.homedir(),"Projects","harness-settings","scripts","mac-pm2-status.cjs");
  if(!fs.existsSync(target)){
    console.error("Update the harness-settings checkout before checking PM2 startup.");
    process.exitCode=1;
  }else{
    const r=spawnSync(process.execPath,[target],{stdio:"inherit",timeout:60000});
    process.exitCode=r.status===null?1:r.status;
  }
}
