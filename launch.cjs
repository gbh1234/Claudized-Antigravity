const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const {readPort, listPages, PORT_FILE, PID_FILE}=require('./cdp');
const exe=path.join(process.env.LOCALAPPDATA,'Programs','antigravity','Antigravity.exe');
const log=msg=>fs.appendFileSync(path.join(__dirname,'launch.log'),new Date().toISOString()+' '+msg+'\n');
async function ready(){
  try{
    const port=readPort();
    if(!port)return false;
    const address=fs.readFileSync(PORT_FILE,'utf8').trim().split(/\r?\n/)[1];
    const res=await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(1500)});
    const version=await res.json();
    return address && new URL(version.webSocketDebuggerUrl).pathname===address && (await listPages(port)).length>0;
  }catch{return false}
}
async function main(){
  if(!fs.existsSync(exe))throw Error('Missing Antigravity.exe');
  const app=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port=0'],{detached:true,stdio:'ignore',cwd:path.dirname(exe)});
  app.unref();
  for(let i=0;i<60;i++){
    await wait(1000);
    if(!await ready())continue;
    if(fs.existsSync(PID_FILE)){
      const pid=Number(fs.readFileSync(PID_FILE,'utf8'));
      let alive=false;
      if(Number.isSafeInteger(pid)&&pid>0)try{process.kill(pid,0);alive=true}catch{}
      if(alive){
        const stamp=fs.statSync(PID_FILE).mtimeMs;
        const outdated=['inject.js','cdp.js','webfonts.js','titles.js','i18n.js','modes.js','projects.js','gemini-dock.js','update.js'].some(f=>fs.statSync(path.join(__dirname,f)).mtimeMs>stamp);
        if(!outdated){log('Watcher current: '+pid);return}
        log('Refreshing outdated watcher '+pid);
        require('node:child_process').execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',path.join(__dirname,'stop-outdated.ps1'),String(pid)],{windowsHide:true,timeout:15000});
        await wait(1000);
      }
    }
    const watcher=spawn(process.execPath,[path.join(__dirname,'inject.js'),'--watch'],{detached:true,windowsHide:true,stdio:'ignore',cwd:__dirname});
    watcher.unref();
    await wait(3000);
    if(watcher.exitCode!==null)throw Error('Watcher exited. Check watch.log');
    log('Watcher started: '+watcher.pid);
    if(Number(fs.readFileSync(PID_FILE,'utf8'))!==watcher.pid)throw Error('Watcher PID mismatch');
    return;
  }
  throw Error('No active debugging port. Quit existing Antigravity from tray before launch.');
}
main().catch(e=>{log(e.message);process.exitCode=1});
