// One local drawing surface per active flip. 180 × 300 is the card's design space.
const W = 180, H = 300;
export const surface = {width:324, height:486, left:72, top:120};
const {sin,cos,PI} = Math;
function smooth(a:number,b:number,x:number) {
  const t = Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

// A shared, soft falloff for the gold core and amber halo, tinted by intensity.
function makeLight() {
  const tile = document.createElement("canvas");
  tile.width=tile.height=96;
  const g=tile.getContext("2d")!;
  const gradient=g.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,"#fff6bd");
  gradient.addColorStop(.12,"#ffcd59de");
  gradient.addColorStop(.32,"#ff7b1590");
  gradient.addColorStop(.65,"#ff430227");
  gradient.addColorStop(1,"#ff540000");
  g.fillStyle=gradient;
  g.fillRect(0,0,96,96);
  return tile;
}

let light:HTMLCanvasElement | undefined;

// Walk the rounded frame from the lower midpoint, along both sides to the crown.
function rim(u:number) {
  const s=u*(W+H);
  const radius=9;
  if(s<90-radius) return {x:s,y:H,nx:0,ny:1};
  if(s<90+radius){
    const a=(s-90+radius)*PI/(4*radius);
    return {x:90-radius+radius*sin(a),y:H-radius+radius*cos(a),nx:sin(a),ny:cos(a)};
  }
  if(s<390-radius) return {x:90,y:390-s,nx:1,ny:0};
  if(s<390+radius){
    const a=(s-390+radius)*PI/(4*radius);
    return {x:90-radius+radius*cos(a),y:radius-radius*sin(a),nx:cos(a),ny:-sin(a)};
  }
  return {x:480-s,y:0,nx:0,ny:-1};
}
const path=Array.from({length:121},(_,i)=>rim(i/120));
type RimPoint=ReturnType<typeof rim>;
const tau=2*PI;

export function flamePainter(ctx:CanvasRenderingContext2D, perspective:number){
  const sprite=light ??= makeLight();
  function bloom(x:number,y:number,r:number,power:number,ry=r) {
    if(power<=0 || r<=0)return;
    ctx.globalAlpha=Math.min(1,power);
    ctx.drawImage(sprite,x-r,y-ry,2*r,2*ry);
  }
  function star(x:number,y:number,r:number,power:number) {
    bloom(x,y,r*1.6,power);
    ctx.globalAlpha=power;
    ctx.fillStyle="#fff9cf";
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=i*PI/4, len=i%2?r*.075:r;
      ctx.lineTo(x+cos(a)*len,y+sin(a)*len*.68);
    }
    ctx.closePath();ctx.fill();
  }

  // Ember velocities are picked once. Each launch position will then stay in
  // screen space even while the card turns past it.
  const sparks=Array.from({length:48},(_,i)=>{
    const side=i%2?1:-1;
    const u=Math.random(), drift=Math.random();
    return {
      side,edge:rim(u),time:u*.69+.06+Math.random()*.37,
      lifetime:.42+Math.random()*.67,dx:side*(5+drift*31),
      rise:36+Math.random()*66,phase:tau*Math.random(),
      size:.45+Math.random()*1.1,origin:null as {x:number;y:number}|null
    };
  });

  return function paint(t:number, progress:number) {
    const angle=progress*PI, squeeze=Math.abs(cos(angle)), tilt=sin(angle);
    // Perspective division keeps the heat line attached at grazing angles.
    function project(edge:RimPoint,side:number) {
      const x=side*edge.x;
      const depth=perspective/(perspective+x*tilt*(progress<.5?1:-1));
      return {x:W/2+x*squeeze*depth,y:H/2+(edge.y-H/2)*depth};
    }
    ctx.clearRect(-surface.left,-surface.top,surface.width,surface.height);
    ctx.globalCompositeOperation="lighter";
    const flash=smooth(.40,.69,t)*(1-smooth(.7,1.27,t));
    const edgeFlash=Math.pow(tilt,12);
    bloom(90,150,150,.17*flash,218);
    bloom(90,150,8+14*edgeFlash,edgeFlash*.88,222);

    // Two travelling fronts. Narrow hot cores and the larger, cooler wisps
    // have different convection speeds so their contours never move as one.
    const front=t/.76;
    for(const side of [-1,1]){
      if(t>=1.65) break;
      const pts=path.map(p=>project(p,side));
      const speed=side*5+t*15;
      for(let i=0;i<pts.length;i++){
        const u=i/120, age=t-u*.76, {x,y}=pts[i];
        const heat=smooth(-.015,.055,age)*(1-smooth(.28,.87,age));
        if(heat<=0)continue;
        const noise=sin(i*.63+speed)+.6*sin(i*1.19+t*22+side)+.42*sin(i*.22+t*9);
        const rise=Math.max(0,(.41+.32*noise)*heat);
        const width=12+10*rise;
        bloom(x,y,width,(.2+.14*rise)*heat,width*1.25);
        if(i%2 || i===120)continue;
        const edge=path[i], outward=edge.nx*side;
        const sway=sin(t*9+i*.32+side)*9+cos(i*.9-t*11)*3;
        // Lower the flames below the position label in the middle of the top edge.
        const crest=edge.y===0 ? .27+.73*smooth(22,54,edge.x) : 1;
        const height=(9+rise*34)*heat*crest;
        const dx=outward*height*.56+sway*heat;
        const dy=height*(-.9+1.25*edge.ny+.1*noise);
        const next=pts[i+2];
        // The open flame curls upward with a thin ivory heart.
        for (const core of [false,true]) {
          const m=core ? .49 : 1;
          ctx.globalAlpha=heat*(core ? .68 : .35+.12*rise);
          ctx.fillStyle=core?"#ffe687":"#ff7a0a";
          ctx.beginPath();ctx.moveTo(x,y);
          ctx.bezierCurveTo(
            x+dx*m*.4,y+dy*m*.5,
            x+dx*m-sway*1.5,y+dy*m*.52,
            x+dx*m,y+dy*m
          );
          ctx.bezierCurveTo(
            x+dx*m-sway*.5+outward*2,y+dy*m*.4,
            next.x+dx*m*.52,next.y+dy*m*.5,
            next.x,next.y
          );
          ctx.closePath();ctx.fill();
        }
      }
      for(const [weight,color,alpha] of [[4,"#ff8713",.47],[1.55,"#fff6be",.98]] as const){
        ctx.lineWidth=weight;ctx.strokeStyle=color;ctx.lineCap="round";
        for(let i=1;i<pts.length;i++){
          const age=t-i/120*.76;
          if(age<0||age>.86)continue;
          const warm=1-smooth(.24,.86,age);
          ctx.globalAlpha=alpha*warm;
          ctx.beginPath();ctx.moveTo(pts[i-1].x,pts[i-1].y);ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke();
        }
      }
      if(front<1){
        const tip=project(rim(front),side);
        star(tip.x,tip.y,15+sin(t*31)*3,.94);
      }
    }
    const flare=smooth(.67,.76,t)*(1-smooth(.76,1.14,t));
    if(flare>0)star(90,0,37*flare,flare);
    for(const p of sparks){
      const f=(t-p.time)/p.lifetime;
      if(f<0||f>=1)continue;
      const base=p.origin ??= project(p.edge,p.side);
      const x=base.x+p.dx*(1-(1-f)**2)+sin(f*9+p.phase)*5*f;
      const y=base.y-p.rise*f*(1.35-.38*f);
      const a=smooth(0,.08,f)*(1-smooth(.26,1,f))*(.76+.24*sin(t*18+p.phase));
      bloom(x,y,p.size*6,a*.78);
      ctx.globalAlpha=a;
      ctx.fillStyle=f<.38?"#fff7b6":"#ffc457";
      ctx.beginPath();ctx.ellipse(x,y,p.size*.68,p.size*(1.7-f),p.side*.29,0,tau);ctx.fill();
    }
    ctx.globalAlpha=1;
  };
}
