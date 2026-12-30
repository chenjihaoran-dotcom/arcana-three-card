import {useEffect,useRef} from "react";

import {imageFor,back} from "./deck";
const sheets=new Map<string,Promise<HTMLImageElement>>();
const normals=new Map<number,Float32Array>();
const w=324,h=540;
export function loadArtwork(code:number){
  const url=imageFor(code===back?78:code%78);
  const cached=sheets.get(url);
  if(cached)return cached;
  const sheet=new Promise<HTMLImageElement>((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>{sheets.delete(url);reject(new Error("Card image unavailable"))};
    image.src=url;
  });
  sheets.set(url,sheet);
  return sheet;
}

function surface(img:HTMLImageElement,index:number){
  const cached=normals.get(index);
  if(cached)return cached;
  const tile=document.createElement("canvas");
  tile.width=w;tile.height=h;
  const ctx=tile.getContext("2d")!;
  const single=index>=8&&index<78; const sw=single?img.width:img.width/3,sh=single?img.height:img.height/3;
  const field=new Float32Array(w*h);
  // Blend fine etched lines with broader raised regions of the artwork.
  for(const [blur,weight] of [[.7,.38],[3,.8],[10,1.45]]){
    ctx.filter="blur("+blur+"px)";
    ctx.drawImage(img,single?0:(index===78?2:index%3)*sw,single?0:(index===78?2:Math.floor(index/3))*sh,sw,sh,0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h).data;
    for(let i=0;i<field.length;i++)field[i]+=pixels[i*4]*weight/255;
  }
  const result=new Float32Array(w*h*2);
  for(let i=w+1;i<field.length-w-1;i++){
    const x=field[i+1]-field[i-1],y=field[i+w]-field[i-w];
    const scale=1/Math.sqrt(.036+x*x+y*y);
    result[2*i]=x*scale;result[2*i+1]=y*scale;
  }
  if(normals.size>=10)normals.delete(normals.keys().next().value!);
  normals.set(index,result);
  return result;
}

export default function Relief({index}:{index:number}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const el=ref.current!,ctx=el.getContext("2d");
    if(!ctx)return;
    const parent=el.closest<HTMLElement>(".tilt")||el.parentElement!;
    const still=matchMedia("(prefers-reduced-motion: reduce)");
    const frame=ctx.createImageData(w,h);
    let field:Float32Array|undefined,raf=0,disposed=false;
    function paint(x=.58,y=.82){
      if(!field||disposed)return;
      const data=frame.data;
      for(let i=0;i<w*h;i++){
        const a=field[2*i]*x+field[2*i+1]*y, j=i*4;
        data[j]=a>0?255:8;data[j+1]=a>0?229:5;data[j+2]=a>0?162:12;
        data[j+3]=Math.abs(a)*(a>0?135:186);
      }
      ctx!.putImageData(frame,0,0);
    }
    function move(e:PointerEvent){
      if(still.matches||raf)return;
      raf=requestAnimationFrame(()=>{
        raf=0;
        const box=parent.getBoundingClientRect();
        paint(1-2*(e.clientX-box.left)/box.width,1.1-1.7*(e.clientY-box.top)/box.height);
      });
    }
    function reset(){cancelAnimationFrame(raf);raf=0;paint()}
    const id=index===back?78:index%78;
    loadArtwork(index).then(img=>{if(!disposed){field=surface(img,id);paint()}}).catch(()=>{});
    parent.addEventListener("pointermove",move);
    parent.addEventListener("pointerleave",reset);
    return ()=>{disposed=true;cancelAnimationFrame(raf);parent.removeEventListener("pointermove",move);parent.removeEventListener("pointerleave",reset)};
  },[index]);
  return <canvas className="relief" width={w} height={h} ref={ref} aria-hidden="true"/>;
}
