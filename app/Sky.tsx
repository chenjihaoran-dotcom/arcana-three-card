import {useEffect,useRef} from "react";

const palettes:Record<string,string>={
  "":"#546599",月亮:"#75baff",星星:"#6bcfff",隐者:"#e59643",命运之轮:"#ed9471",
  女祭司:"#ae77ff",太阳:"#ffae43",高塔:"#837fff",世界:"#43cdac"
};
const tau=2*Math.PI, rnd=Math.random, sin=Math.sin, cos=Math.cos;
type Scene={stage:string,card:string};

export default function Sky({stage,card}:Scene){
  const canvas=useRef<HTMLCanvasElement>(null);
  const scene=useRef({stage,card});
  useEffect(()=>{scene.current={stage,card}},[stage,card]);
  useEffect(()=>{
    const el=canvas.current!, c=el.getContext("2d")!;
    if(!c)return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let w=0,h=0,frame=0,last=0,time=0,change=-10,prev="",current="",phase="";
    let x=-500,y=-500,dx=0,dy=0;
    const stars=Array.from({length:850},()=>({u:rnd(),v:rnd(),z:rnd(),a:rnd()*tau}));
    const trail:{x:number,y:number,t:number}[]=[];
    function resize(){
      w=innerWidth;h=innerHeight;
      const d=Math.min(devicePixelRatio, w<760?1.35:1.6);
      el.width=w*d;el.height=h*d;c.setTransform(d,0,0,d,0,0);
    }
    function move(e:PointerEvent){
      if(reduce.matches||e.pointerType==="touch")return;
      x=e.clientX;y=e.clientY;
      if(trail.length<30)trail.push({x,y,t:time});
    }
    function leave(){x=y=-500}
    function glow(a:number,b:number,r:number,color:string,opacity:number,ratio=1){
      c.save();c.translate(a,b);c.scale(1,ratio);
      const g=c.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,color);g.addColorStop(1,color+"00");
      c.fillStyle=g;c.globalAlpha*=opacity;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
    function dot(a:number,b:number,r:number,color:string){
      c.fillStyle=color;c.beginPath();c.arc(a,b,r,0,tau);c.fill();
    }
    function motif(name:string,alpha:number,t:number,age:number){
      if(alpha<=0)return;
      const color=palettes[name]||"#b59365",s=Math.min(w,h),r=s*.36;
      c.save();c.globalAlpha=alpha*(name ? .58 : 1);
      c.translate(w*(w<760?.76:.78)+dx*13,h*.32+dy*12);
      glow(sin(t*.21)*55,cos(t*.19)*43,s*.73,color,name ? .27 : .035);
      for(let j=0;j<9;j++){
        const k=j*.66;
        glow((k-3)*w*.22+sin(t*.15+k)*60,sin(k+t*.12)*s*.24+(3-k)*h*.16,s*.42,color,name ? .055 : .008,.42);
      }
      c.strokeStyle=color;c.lineWidth=.7;
      if(name==="星星"){
        let i=0;
        for(const [a,b] of [[-.83,-.16],[-.46,-.5],[-.1,-.22],[.28,-.34],[.46,.19],[.04,.44],[-.1,-.22]]){
          const u=a*r,v=b*r;
          if(i++===0){c.beginPath();c.moveTo(u,v)}
          else c.lineTo(u,v);
          c.save();c.fillStyle="#fff";c.fillRect(u-1,v-1,2,2);glow(u,v,9,"#bdeaff",.6);c.restore();
        }
        c.setLineDash([r*5*Math.min(1,age/1.5),r*6]);c.stroke();
      }else if(name==="月亮"||name==="女祭司"){
        for(let i=0;i<10;i++){
          const p=t*.18+i*2;
          if(name==="月亮")glow(-w*.32+sin(p)*w*.46,h*(.67-(p%4)*.14),w*.52,"#a1d9ff",.14,.16);
          else glow(w*(sin(i)*.65-.17)+sin(p)*30,0,s*.11,"#be8cff",.13,7);
        }
      }else if(name==="太阳"||name==="隐者"){
        const sun=name==="太阳";
        c.translate(sun?-w*.22:-w*.63,sun?h*.65:h*.13);
        glow(0,0,s*(sun?.84:.22),"#ff9b32",.57);
        glow(0,0,s*(sun?.37:.052),"#ffe198",.85);
        if(sun)for(let i=0;i<32;i++){c.rotate(tau/22);glow(0,r,12,"#ffcc78",.045,40)}
        else dot(0,0,3,"#fffadd");
      }else if(name==="高塔"){
        c.globalAlpha*=.2+.73*Math.exp(-2*(age%7));
        c.strokeStyle="#d1dfff";c.shadowColor="#9d98ff";c.shadowBlur=13;
        c.beginPath();c.moveTo(.35*r,-h*.34);
        for(const [a,b] of [[-.09,-.29],[.08,-.34],[-.26,.18],[-.12,.11],[-.48,.72]])c.lineTo(a*r,b*r);
        c.stroke();
      }else if(name==="世界"||name==="命运之轮"){
        c.rotate(t*.12);
        for(let i=0;i<3;i++){
          c.rotate(tau/3);c.beginPath();c.ellipse(0,0,r,r*(name==="世界"?.65:.88+i*.05),0,0,tau);c.stroke();
          glow(r,0,16,"#ffe6a1",.9);
        }
        if(name==="命运之轮")for(let i=0;i<12;i++){c.rotate(tau/12);c.fillStyle="#ffdeaa";c.fillRect(r*.75,0,r*.22,1)}
      }
      c.restore();
    }

    let dirty=true;
    function refresh(){resize();dirty=true}
    function draw(now:number){
      frame=requestAnimationFrame(draw);
      const still=reduce.matches, state=scene.current;
      if(now-last<1000/(w<760?30:45))return;
      const dt=Math.min(.08,(now-last)/1000);last=now;
      if(!still)time+=dt;
      if(current!==state.card||phase!==state.stage){
        prev=current;current=state.card;phase=state.stage;change=time;dirty=true;
      }
      if(still&&!dirty)return;
      dirty=false;
      const t=still?0:time,age=still?5:time-change,mix=Math.min(1,age/1.1);
      dx+=((x<0?0:x/w-.5)-dx)*.09;dy+=((y<0?0:y/h-.5)-dy)*.09;
      if(still)dx=dy=0;
      c.clearRect(0,0,w,h);
      c.globalCompositeOperation="lighter";
      motif(prev,1-mix,t,age);motif(current,mix,t,age);
      const gather=phase==="shuffle"&&!still;
      // On the spread the card itself supplies the light and embers.
      const burst=phase==="insight"&&!!current&&age<1.55;
      const target=gather?document.querySelector(".primary-button"):null;
      const box=target?.getBoundingClientRect();
      const cx=box?box.left+box.width/2:w/2,cy=box?box.top+box.height/2:h*.68;
      const count=Math.min(330,Math.max(82,w*h/4850));
      for(let i=0;i<count;i++){
        const {u,v,z,a}=stars[i],gold=i%6===0;
        let px=(u*w+dx*z*35+sin(t*.15+a)*z*(gold?18:2)+w)%w;
        let py=(v*h+dy*z*30-(gold?t*(4+z*9):0)%h+h)%h;
        if(gather&&gold){
          const f=Math.min(1,age*1.1)**2;
          px+=(cx-px)*f;py+=(cy-py)*f;
        }else if(gold&&!still){
          const d=Math.hypot(px-x,py-y);
          if(d<150){const f=(1-d/150)*.56;px+=(x-px)*f;py+=(y-py)*f}
        }
        c.globalAlpha=.42+.22*sin(t*(.65+z)+a)+.2*z;
        const size=.26+z*z*(gold?1.14:.65);
        dot(px,py,size,gold?"#ffcf83":"#fff2ed");
        if(z>.93){
          glow(px,py,9,gold?"#ffb054":"#c7b5ff",.43);
          if(i%3===0){
            c.save();c.translate(px,py);c.beginPath();
            for(let j=0;j<8;j++){
              const l=j%2 ? .9 : j%4 ? 7 : 4;
              c.lineTo(l*cos(j*tau/8),l*sin(j*tau/8));
            }
            c.closePath();c.fill();c.restore();
          }
        }
      }
      c.globalAlpha=1;
      if(!still){
        while(trail.length&&time-trail[0].t>.6)trail.shift();
        for(const p of trail)glow(p.x,p.y,5,"#ffcd84",.28*(1-(time-p.t)/.6));
        const m=(t+9)%14;
        if(m<1.3){
          const a=w*(.95-.48*m),b=h*(.05+.32*m);
          const g=c.createLinearGradient(a,b,a+120,b-64);
          g.addColorStop(0,"#fff2cc");g.addColorStop(1,"#ffdfaa00");
          c.globalAlpha=sin(m/1.3*Math.PI);c.strokeStyle=g;c.beginPath();c.moveTo(a,b);c.lineTo(a+120,b-64);c.stroke();c.globalAlpha=1;
        }
      }
      if(burst){
        const f=age/1.55;
        glow(cx,cy,215,"#ffc36c",.6*sin(Math.PI*f));
        for(const p of stars.slice(0,54)){
          const r=(75+145*p.z)*(1-(1-f)**3);
          c.globalAlpha=1-f;dot(cx+r*cos(p.a),cy+r*sin(p.a),1+p.u,"#ffda92");
        }
        c.globalAlpha=1;
      }
      if(phase==="result"&&age<4)glow(w*.5,h*.57,w*.8,palettes[current]||"#deb67e",.27*sin(age*Math.PI/4));
    }
    refresh();frame=requestAnimationFrame(draw);
    window.addEventListener("resize",refresh);
    reduce.addEventListener("change",refresh);
    window.addEventListener("pointermove",move);
    document.addEventListener("pointerleave",leave);
    return ()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("resize",refresh);
      reduce.removeEventListener("change",refresh);
      window.removeEventListener("pointermove",move);
      document.removeEventListener("pointerleave",leave);
    };
  },[]);
  return <canvas ref={canvas} className="sky" aria-hidden="true"/>;
}
