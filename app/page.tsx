"use client";

import Sky from "./Sky";
import { useRef, useState, useEffect } from "react";

import {back,draw,face,storeReading,engraving,hover,topics,parseSpread,positions} from "./deck";
import Relief, {loadArtwork} from "./Relief";
import FlameReveal from "./FlameReveal";

type PickedCard = {code:number; position:number; fresh:boolean};

export default function Home() {
  const [question,setQuestion]=useState("");
  const [error,setError]=useState("");
  const [topic, setTopic] = useState("想知道的事");
  const [stage, setStage] = useState<"ready" | "shuffle" | "draw" | "result">("ready");
  const [drawn, setDrawn] = useState<PickedCard[]>([]);
  const hand = useRef<number[]>([]);
  const latest = drawn.at(-1);
  // Preserve click order for the sky, and spread order for the reading.
  const slots = positions.map((_,i) => drawn.find(card => card.position === i));

  const [origin,setOrigin]=useState({x:0,y:0,size:0});
  const [leaving,setLeaving]=useState(false);
  useEffect(()=>{
    const restore=()=>{
      setLeaving(false);
      const spread=parseSpread();
      if(!spread)return;
      setQuestion(spread.question);setTopic(spread.topic);
      setDrawn(spread.drawn.map((code,position) => ({code,position,fresh:false})));
      setStage("result");
      requestAnimationFrame(()=>document.querySelector(".reading-panel")?.scrollIntoView({block:"center"}));
    };
    restore();
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore);
  },[]);
  function reset(){
    history.replaceState(history.state,"",location.pathname);
    setQuestion("");setError("");setStage("ready");setDrawn([]);setLeaving(false);window.scrollTo(0,0);
  }
  function openReading(){
    if(leaving || drawn.length !== positions.length)return;
    let key:string;
    try{key=storeReading(topic,slots.map(card => card!.code),question)}catch{setError("浏览器无法暂存问题，请允许本站使用会话存储，或清空问题后查看通用解读。");return}
    history.replaceState(history.state,"",location.pathname+key);
    setLeaving(true);
    window.setTimeout(()=>location.assign("/reading"+key),matchMedia("(prefers-reduced-motion: reduce)").matches?0:580);
  }
  function startReading(e:React.MouseEvent<HTMLButtonElement>) {
    history.replaceState(history.state,"",location.pathname);
    const b=e.currentTarget.getBoundingClientRect();
    const x=e.detail?e.clientX:b.left+b.width/2,y=e.detail?e.clientY:b.top+b.height/2;
    setOrigin({x,y,size:2*Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))});
    // Warm only this hand while the shuffle is running. Still deal in click order.
    const shuffled:number[]=[];
    for(let i=0;i<positions.length;i++)shuffled.push(draw(shuffled));
    hand.current=shuffled;
    setStage("shuffle");
    setDrawn([]);

  }

  useEffect(() => {
    if (stage !== "shuffle") return;
    let disposed=false;
    let timer:number, limit:number;
    const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wave=new Promise<void>(done=>{timer=window.setTimeout(done,still?80:1320)});
    const artwork=Promise.allSettled(hand.current.map(loadArtwork));
    const timeout=new Promise<void>(done=>{limit=window.setTimeout(done,still?1400:2600)});
    Promise.race([Promise.all([wave,artwork]),timeout]).then(()=>{
      if(!disposed)setStage("draw");
    });
    return () => {disposed=true;clearTimeout(timer);clearTimeout(limit)};
  }, [stage]);

  useEffect(() => {
    if (stage === "draw") document.querySelector(".reading-panel")?.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center"});
  }, [stage]);

  function drawCard(position:number) {
    if(stage !== "draw" || slots[position])return;
    const code=hand.current[drawn.length];
    const nextDrawn = [...drawn, {code,position,fresh:true}];
    setDrawn(nextDrawn);
    if (nextDrawn.length === 3) setStage("result");
  }

  return (
    <main className="site-shell">
      <div className="galaxy" aria-hidden="true" />
      <Sky stage={stage} card={latest ? face(latest.code).name : ""} />
      {stage==="shuffle" && <div className="water" aria-hidden="true" style={{left:origin.x,top:origin.y,width:origin.size,height:origin.size}}><i/><i/><i/></div>}
      {leaving && <div className="passage" aria-hidden="true"><span>✦</span></div>}
      <nav className="topbar">
        <div className="brand"><span className="brand-mark">✦</span> ARCANA / 01</div>
        <button className="text-button" onClick={reset} disabled={leaving}>重新开始 ↗</button>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">78 张牌 · 正逆位</p>
          <h1 lang="en">Ask the<br /><em>Universe</em></h1>

          <div className="question-box">
            <label htmlFor="question">你此刻想问什么？</label>
            <textarea id="question" maxLength={500} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="可以是一件事，也可以是一种说不清的感觉……" />
            <div className="topic-row">
              <span>占卜主题</span>
              <div className="topic-options">
                {topics.map((item) => (
                  <button key={item} aria-pressed={topic === item} className={topic === item ? "topic active" : "topic"} onClick={() => setTopic(item)}>{item==="想知道的事"?"自动识别":item}</button>
                ))}
              </div>
            </div>
            <button className="primary-button" onClick={startReading} disabled={stage === "shuffle" || leaving}>
              {stage === "shuffle" ? "正在洗牌 ···" : "开始这次占卜"} <span>→</span>
            </button>
          </div>
        </div>

        <div className="hero-visual" aria-label="塔罗牌装饰图">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="print hero-back" {...hover} style={engraving(back)}><Relief index={back}/></div>
          <div className="print hero-sun" {...hover} style={engraving(5)}><Relief index={5}/></div>
          <p className="visual-caption">78 CARDS<br /><span>你的故事，从这里开始</span></p>
        </div>
      </section>

      {stage !== "ready" && stage !== "shuffle" && (
        <section className="reading-panel" aria-live="polite">
          <div className="reading-header"><p className="eyebrow">THE SPREAD / {topic}</p><h2>过去 · 现在 · 未来</h2></div>
          <div className="deck-row">
            {slots.map((pick,position) => {
              const card=pick && face(pick.code);
              return (
              <div className="draw-slot" key={position}>
                <span className="slot-label">{positions[position]}</span>
                <div className="tilt" {...hover}>
                  <div className={pick ? "flip opened" : "flip"}>
                    <button type="button" className="print deck-back" style={engraving(back)} onClick={()=>drawCard(position)} disabled={!!pick} aria-label={positions[position]+" · 点击抽牌"}><Relief index={back}/></button>
                    {pick && <div className="print revealed-card" style={engraving(pick.code)}><Relief index={pick.code}/></div>}
                  </div>
                  {pick?.fresh && <FlameReveal />}
                </div>
                <div className={pick?.fresh ? "legend appearing" : "legend"}>{card ? <><b>{card.name}</b><small>{card.direction} · {card.keyword}</small></> : "点击抽牌"}</div>
              </div>
            )})}
          </div>
          {stage === "draw" && <p className="hint">请依次抽出三张牌，让直觉替你做选择。</p>}
          {error && <p role="alert">{error}</p>}
          {stage === "result" && <button className="insight-link" disabled={leaving} onClick={openReading}>查看启示</button>}
        </section>
      )}
      <footer>ARCANA / 01 <span>不构成现实决策建议。</span></footer>
    </main>
  );
}

