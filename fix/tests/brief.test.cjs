// Local-only simulated DOM tests. No network, actual clipboard or download.
// Run: node --test fix/tests/brief.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];

function fixture({ failCopy=false, failDownload=false }={}) {
 const elem = () => ({
  value:'', hidden:true, disabled:true, textContent:'', listeners:{}, focused:false, selected:false,
  addEventListener(name,fn){ (this.listeners[name]??=[]).push(fn); },
  async fire(name,event={}){ for(const f of this.listeners[name]??[])await f(event); },
  focus(){ this.focused=true; }, select(){ this.selected=true; }
 });
 const ids=Object.fromEntries(["expected","actual","frequency","tools","access","brief-form","brief-status","brief-result","brief-output","brief-copy","brief-download"].map(id=>[id,elem()]));
 const copied=[], downloads=[], revoked=[];
 const document={getElementById:id=>ids[id], createElement:()=>({click(){downloads.push({href:this.href,name:this.download});}})};
 const navigator={clipboard:{async writeText(s){if(failCopy)throw Error('blocked');copied.push(s);}}};
 class Blob {constructor(parts,options){this.parts=parts;this.options=options;}}
 const URL={createObjectURL(blob){if(failDownload)throw Error('blocked');downloads.push(blob.parts.join(''));return 'blob:fixture';},revokeObjectURL:x=>revoked.push(x)};
 vm.runInNewContext(script,{document,navigator,Blob,URL,setTimeout:f=>f()});
 const good=()=>Object.assign(ids.expected,{value:"Complete tests"})&&Object.assign(ids.actual,{value:"Missing test file"})&&Object.assign(ids.frequency,{value:"Every run"})&&Object.assign(ids.tools,{value:"Python 3"})&&Object.assign(ids.access,{value:"Public repository"});
 const submit=async()=>{let prevented=false;await ids["brief-form"].fire("submit",{preventDefault(){prevented=true;}});assert.equal(prevented,true);};
 return { ids, good, submit, copied, downloads, revoked };
}

test('native labeled fields, no submission target, manually opened LinkedIn',()=>{
 assert.match(html, /<form class="brief" id="brief-form" hidden aria-describedby="brief-privacy">/);
 for(const id of ["expected","actual","frequency","tools","access"])assert.ok(html.includes('for="'+id+'"'));
 assert.match(html, /href="https:\/\/www\.linkedin\.com\/in\/loser1"/);
 assert.doesNotMatch(html, /<form[^>]+(?:action|method)=/i);
 assert.doesNotMatch(html, /<textarea[^>]+name=|<select[^>]+name=/i);
});

test('five fields create plain text, copy and download only after explicit actions',async()=>{
 const f=fixture();f.good();f.ids.actual.value='<example> missing input';
 assert.equal(f.ids["brief-form"].hidden,false);
 assert.equal(f.ids["brief-copy"].disabled,true);
 await f.submit();
 const out=f.ids["brief-output"].value;
 assert.match(out,/Expected result:\nComplete tests/);
 assert.match(out,/What goes wrong:\n<example> missing input/);
 assert.match(out,/Code access:\nPublic repository/);
 assert.equal(f.ids["brief-result"].hidden,false);
 assert.equal(f.copied.length,0);assert.equal(f.downloads.length,0);
 await f.ids["brief-copy"].fire("click");
 assert.deepEqual(f.copied,[out]);
 await f.ids["brief-download"].fire("click");
 assert.equal(f.downloads[0],out);
 assert.equal(f.downloads[1].name,"ai-agent-fix-brief.txt");
 assert.deepEqual(f.revoked,["blob:fixture"]);
 await f.ids["brief-form"].fire("input");
 assert.equal(f.ids["brief-output"].value,"");
 assert.equal(f.ids["brief-copy"].disabled,true);
});

test('blank, overlong, probable secret/contact and invalid access are rejected',async()=>{
 for(const [id,value,pattern] of [
  ["expected","  ",/complete/],["actual","x".repeat(1001),/too long/],
  ["tools","password=sample012345",/Possible secret/],
  ["actual","demo@example.invalid",/Possible secret/],
  ["access","send credentials",/Choose a code access option/]
 ]){
  const f=fixture();f.good();f.ids[id].value=value;await f.submit();
  assert.match(f.ids["brief-status"].textContent,pattern);
  assert.equal(f.ids["brief-output"].value,"");
  assert.equal(f.ids["brief-download"].disabled,true);
 }
});

test('clipboard and download failure allow manual selection',async()=>{
 const f=fixture({failCopy:true,failDownload:true});f.good();await f.submit();
 await f.ids["brief-copy"].fire("click");
 assert.match(f.ids["brief-status"].textContent,/copy it manually/);
 assert.equal(f.ids["brief-output"].selected,true);
 await f.ids["brief-download"].fire("click");
 assert.match(f.ids["brief-status"].textContent,/Download unavailable/);
});
