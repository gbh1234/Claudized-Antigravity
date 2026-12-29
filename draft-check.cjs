const fs=require('fs'),s=fs.readFileSync('gravity.js','utf8');
const parts=s.slice(s.indexOf('  const presets='),s.indexOf('  function greetingName'))+s.slice(s.indexOf('  function makeDraft'),s.indexOf('  function draftRange'));
const items=Function(parts+';return Object.entries(presets).flatMap(([mode,groups])=>groups.flatMap(([k])=>catalog[k].map(([label,p])=>[label, makeDraft(p,mode==="code")])));')();
const c=require('./cdp');
(async()=>{const p=(await c.listPages(c.readPort())).find(t=>/^https?:\/\/(localhost|127\.0\.0\.1)/.test(t.url));if(!p)throw Error('No local window');const session=await c.CdpSession.connect(p.webSocketDebuggerUrl);try{
const report=await session.evaluate(`(()=>{const ed=document.querySelector('.agy-home .surface-composer [contenteditable=true]');if(!ed)return null;const text=ed.innerText.trim();const items=${JSON.stringify(items)};return {exact:items.find(([,p])=>p===text)?.[0],recognized:items.filter(([,p])=>text.includes(p)).map(([l])=>l),extra:text.replaceAll(/CG-keep/g,'').length,textLength:text.length,mode:document.querySelector('.agy-home').dataset.cgMode}})()`);console.log(report)
}finally{session.close()}})()

