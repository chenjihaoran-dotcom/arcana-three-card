const assert = require('node:assert/strict');
const fs = require("node:fs");
const {buildSync} = require("esbuild");
const {runInThisContext} = require("node:vm");
const {interpret, libraries, scenes, face, cards} = runInThisContext(buildSync({
  stdin: {
    contents: 'export {interpret,libraries} from "./app/interpret"; export {scenes} from "./app/readings/scenes"; export {face,cards} from "./app/meanings";',
    resolveDir: process.cwd()
  },
  bundle: true, platform: "node", format: "iife", globalName: "arcana", write: false
}).outputFiles[0].text + "\narcana;");
assert.equal(cards.length,78);
const topics=Object.keys(libraries);
const all=new Set();
let total=0;
for (const t of topics) {
 const book=libraries[t];
 assert.deepEqual(Object.keys(book),cards.map(c=>c.name));
 for(const code of Array.from({length:156},(_,i)=>i)){
   const {name,reversed}=face(code);
   const note=book[name][+reversed];
   assert.ok(note.length>10 && /[。？]$/.test(note),note);
   all.add(note);
   for(let i=0;i<3;i++){
     const picked=[code,(code+13)%156,(code+42)%156];
     picked.unshift(...picked.splice(3-i,i));
     const r=interpret('',t,picked);
     assert.equal(r.notes[i], note);
     assert.equal(r.title,t);
     assert.ok(r.extra.includes(name), r.extra);
     assert.ok(!/undefined|null|「前」|「今」|自我探索/.test(JSON.stringify(r)));
     total++;
   }
 }
}
assert.equal(all.size,780);
console.log(all.size,'distinct notes,',total,'topic/position/direction tests');
const qs=[
'对方拉黑我了','二选一我怎么选','我们还会复合吗','我要主动联系他吗','他喜欢我吗','我们冷战了','和闺蜜的友情','我能脱单吗','这段感情还该继续吗',
'等面试消息','面试怎么准备','我要不要辞职','我能升职加薪吗','我能做副业吗','和领导的关系','项目什么时候交付','我不想上班',
'该不该联系导师','留学申请能录取吗','考试结束等成绩','考研能上岸吗','专业怎么选','我总是学不进去','小组作业能交上吗','英语记不住',
'我的欠款','最近投资基金会怎么样','共同开支','要不要买房','如何才能存下钱','工资能到账吗','退款能回来吗',
'我要不要换城市','我还该继续吗','现在时机如何','家里反对怎么办','我会后悔吗','该抓住这次机会吗'
];
assert.equal(scenes.length,qs.length);
for(let i=0;i<qs.length;i++){
 let [t,label]=scenes[i], q=qs[i];
 for (const selected of [t,'想知道的事']) {
  let response=interpret(q,selected,[0,37,5]);
  assert.equal(response.title,t+' · '+label,q);
  assert.deepEqual(response,interpret(q,selected,[0,37,5]));
 }
 for (const other of topics) assert.ok(interpret(q,other,[0,37,5]).title.startsWith(other));
}
console.log(qs.length,'automatic, manual and replay checks passed');
for (const [q,t] of [['这次面试什么时候有消息','事业'],['两个offer选哪个','选择'],['我和女朋友异地','关系'],['我该不该联系导师','学业'],['如何处理同事关系','事业'],['选A还是B','选择'],['要不要买股票','财务'],['想跳槽换工作','事业'],['考研还是去工作','选择'],['我应该表白吗','关系'],['学业会顺利吗','学业'],['以后财运','财务'],['我和他','关系'],['会不会回我消息','关系'],['我该怎么办','三张牌'],['    ','三张牌']]) {
  assert.ok(interpret(q,'想知道的事',[0,13,5]).title.startsWith(t),q);
}
for(const path of ['app/page.tsx','app/reading/page.tsx']){
 assert.doesNotMatch(fs.readFileSync(path,'utf8'),/quiet space|自我探索|问题仅在|可留空|\{card.text\}/i);
}
for(const file of ['interpret.ts',...fs.readdirSync('app/readings').map(f=>'readings/'+f)]){
 assert.doesNotMatch(fs.readFileSync('app/'+file,'utf8'),/\bfetch\(|http(s)?:|Math.random|XMLHttpRequest|WebSocket/);
}
console.log('routing, copy and local reading verified');
