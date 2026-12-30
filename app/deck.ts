export {cards,face} from "./meanings";
import {cards} from "./meanings";
export const back=156;
export function imageFor(index:number){
 return index>=8&&index<78?"/deck/"+index+".webp":"/engravings.webp";
}
export function engraving(code:number){
 const id=code===back?78:code%78;
 const index=id===78?8:id;
 const single=id>=8&&id<78;
 return {
   "--foil-origin":id===5?"50% 28%":code===back?"50% 47%":"50% 50%",
   backgroundImage:"url("+imageFor(id)+")",backgroundSize:single?"100% 100%":"300% 300%",
   backgroundPosition:single?"center":(index%3)*50+"% "+Math.floor(index/3)*50+"%",
   rotate:code>=78&&code!==back?"180deg":"0deg"
 };
}
function tilt(e:React.PointerEvent<HTMLElement>){
  if(e.pointerType!=="mouse")return;
  const b=e.currentTarget.getBoundingClientRect();
  const u=(e.clientX-b.left)/b.width, v=(e.clientY-b.top)/b.height;
  e.currentTarget.style.setProperty("--rx",(0.5-v)*13+"deg");
  e.currentTarget.style.setProperty("--ry",(u-0.5)*16+"deg");
}
function rest(e:React.PointerEvent<HTMLElement>){
  for(const key of ["--rx","--ry"])e.currentTarget.style.removeProperty(key);
}
export const hover={onPointerMove:tilt,onPointerLeave:rest};



export const topics=["想知道的事","关系","选择","事业","学业","财务"];
export const positions=["过去","现在","未来"];
export function draw(used:number[]){
 const pool=cards.filter(c=>!used.some(code=>code%78===c.id));
 return pool[Math.floor(Math.random()*pool.length)].id+(Math.random()<.5?78:0);
}
export function storeReading(topic:string,drawn:number[],question:string){
 const token=crypto.randomUUID();
 const hash="#r-"+topics.indexOf(topic)+"-"+drawn.join(".")+"-"+token;
 try{sessionStorage.setItem(token,question)}catch{if(question)throw new Error("storage")}
 return hash;
}
export function parseSpread(){
 const hash=location.hash;
 const old=/^#spread-([0-3])-([0-7]{3})$/.exec(hash);
 const m=/^#r-([0-5])-(\d{1,3}\.\d{1,3}\.\d{1,3})-([a-f0-9-]{36})$/.exec(hash);
 if(!old&&!m)return null;
 const drawn=m?m[2].split(".").map(Number):old![2].split("").map(Number);
 if(drawn.some(n=>n>155)||new Set(drawn.map(x=>x%78)).size!==3)return null;
 let question:string|null=null;
 if(m)try{question=sessionStorage.getItem(m[3])}catch{}
 return {topic:topics[Number((m||old)![1])],drawn,question:question||"",missing:!!m&&question===null,hash};
}
