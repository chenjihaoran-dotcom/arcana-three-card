"use client";

import {useEffect,useState} from "react";
import {interpret} from "../interpret";
import {face,engraving,hover,positions,parseSpread} from "../deck";
import Sky from "../Sky";
import Relief from "../Relief";

export default function Reading(){
  const [spread,setSpread]=useState<ReturnType<typeof parseSpread>>(null);
  useEffect(()=>{
    const data=parseSpread();
    if(!data){location.replace("/");return}
    setSpread(data);
    document.title="本次启示 · ARCANA / 01";
  },[]);
  if(!spread)return <main className="waiting" aria-label="正在展开启示">✦</main>;
  const result=interpret(spread.question,spread.topic,spread.drawn);
  return <main className="site-shell oracle">
    <div className="galaxy" aria-hidden="true"/>
    <Sky stage="insight" card={face(spread.drawn[2]).name}/>
    <nav className="topbar">
      <div className="brand"><span className="brand-mark">✦</span> ARCANA / 01</div>
      <a className="text-button" href="/">重新开始</a>
    </nav>
    <section className="oracle-body">
      <p className="eyebrow">YOUR READING <span>✦</span> {result.title}</p>
      <h1>牌面想告诉你的事</h1>
      {spread.question&&<blockquote>{spread.question}</blockquote>}
      {spread.missing&&<p className="notice">此标签页没有原问题，以下按牌阵和主题解读。</p>}
      {result.unknown&&<p className="notice">这次按牌面解读。返回牌阵后，也可以选一个更贴近问题的主题。</p>}
      <section className="synthesis"><h2>三张牌的联系</h2><p>{result.summary}</p>{result.extra&&<p>{result.extra}</p>}</section>
      <div className="insights">{spread.drawn.map((index,i)=>{
        const card=face(index);
        return <article key={index}>
          <div {...hover} className="tilt">
            <div className="print" style={engraving(index)}><Relief index={index}/></div>
          </div>
          <div>
            <p className="era">{positions[i]} · {card.direction}</p>
            <h2>{card.name}<small>{card.keyword}</small></h2>
            <p className="meaning">{result.notes[i]}</p>
          </div>
        </article>;
      })}</div>
      <section className="synthesis"><h2>可以试试</h2><p>{result.action}</p></section>
      <a className="insight-link" href={"/"+spread.hash}>返回牌阵</a>
    </section>
    <footer>ARCANA / 01 <span>不构成现实决策建议。</span></footer>
  </main>
}

