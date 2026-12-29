const fs=require('fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
const code=s.slice(s.indexOf('  const presets='),s.indexOf('  function greetingName'))+s.slice(s.indexOf('  function makeDraft'),s.indexOf('  function draftRange'));
const {templates:all,suggestionSpan:span}=Function(code+';return {templates,suggestionSpan}')();
assert.equal(all.length,80);
assert.equal(span('custom text'),null);
for(const a of all){
  assert.equal(span(a.slice(0,-1)),null);
  for(const b of all){
    for(const old of [a,b+'\n\n'+a]){
      const raw='Note: '+old+' / end',r=span(raw);
      assert.equal(raw.slice(0,r.start)+b+raw.slice(r.end),'Note: '+b+' / end');
    }
  }
}
console.log('OK: 6400 pairs, mixed content and old chains');
