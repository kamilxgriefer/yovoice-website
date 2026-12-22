// node tools/capture-app-screens.mjs <outdir> <name...>: app captures through headless Chrome, two tabs at a time (see capture-app-screens.md)
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const out=process.argv[2]; fs.mkdirSync(out,{recursive:true});
const prof=fs.mkdtempSync(path.join(os.tmpdir(),'yocap-'));
const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=9377','--user-data-dir='+prof,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(let i=0;i<40;i++){try{await fetch('http://127.0.0.1:9377/json/version');break}catch{await sleep(250)}}
async function shot(name,q){
  const t=await (await fetch('http://127.0.0.1:9377/json/new?about:blank',{method:'PUT'})).json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const p=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id){p.get(m.id)?.(m.result);p.delete(m.id)}};
  const c=(method,params={})=>new Promise(r=>{p.set(++id,r);ws.send(JSON.stringify({id,method,params}))});
  await c('Page.enable');
  await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await c('Page.navigate',{url:'http://127.0.0.1:8751/?'+q});
  let last=0; const t0=Date.now();
  while(Date.now()-t0<55000){ await sleep(4000);
    const s=await c('Page.captureScreenshot',{format:'png'}); const n=s.data.length;
    if(n>200000&&Math.abs(n-last)<n*0.03&&Date.now()-t0>20000){fs.writeFileSync(`${out}/${name}.png`,Buffer.from(s.data,'base64'));console.log(name,n,Math.round((Date.now()-t0)/1000)+'s');last=-1;break}
    last=n; if(Date.now()-t0>50000){fs.writeFileSync(`${out}/${name}.png`,Buffer.from(s.data,'base64'));console.log(name,'timeout',n)} }
  ws.close();
}
const all=[['e-home','state=populated&tab=home'],['e-chats','state=populated&tab=chats'],['e-empty','state=empty&tab=home'],['e-servers','state=populated&tab=servers'],['e-friends','state=populated&tab=friends']];const jobs=all.filter(j=>process.argv.slice(3).includes(j[0]));
const rest=[...jobs]; await Promise.all([0,1].map(async()=>{while(rest.length)await shot(...rest.shift())}));
ch.kill(); process.exit(0);
