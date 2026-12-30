import { useLayoutEffect, useRef, useState } from "react";
import { flamePainter, surface } from "./flame";

// Mounted only for a newly picked card, never when restoring a reading.
export default function FlameReveal() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [finished, setFinished] = useState(false);

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const flip = el.parentElement?.querySelector<HTMLElement>(".flip");
    const face = flip?.querySelector<HTMLElement>(".revealed-card");
    if (!flip || !face || !flip.offsetWidth) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !flip.animate) {
      setFinished(true);
      return;
    }

    const turn = flip.animate(
      [{transform:"rotateY(0deg)"}, {transform:"rotateY(180deg)"}],
      {delay:160, duration:880, easing:"cubic-bezier(.44,0,.21,1)", fill:"both"}
    );
    // Advance the card and paint the rim on the same frame, even if the
    // compositor could otherwise rotate the card ahead of a slow canvas.
    turn.pause();
    turn.currentTime=0;
    const shine = face.animate([
      {filter:"brightness(1)", offset:0},
      {filter:"brightness(1.4) saturate(1.32)", offset:.32},
      {filter:"brightness(1.15) saturate(1.14)", offset:.58},
      {filter:"brightness(1)", offset:1}
    ], {delay:410, duration:870, easing:"ease-out"});

    const scale = Math.min(2, devicePixelRatio) * flip.offsetWidth / 180;
    el.width = Math.round(surface.width * scale);
    el.height = Math.round(surface.height * scale);
    const ctx = el.getContext("2d");
    ctx?.setTransform(scale, 0, 0, scale, surface.left*scale, surface.top*scale);
    const paint = ctx && flamePainter(ctx, parseFloat(getComputedStyle(el.parentElement!).perspective)*180/flip.offsetWidth);
    let frame = 0;
    let stopped = false;
    const start = performance.now();
    let settled = false;
    function cleanup(){
      stopped = true;
      cancelAnimationFrame(frame);
      turn.cancel();
      shine.cancel();
      reduced.removeEventListener("change", finish);
    }
    function finish(){
      cleanup();
      setFinished(true);
    }
    function draw(now:number) {
      if(stopped)return;
      const elapsed = Math.max(0, now-start);
      if(elapsed >= 2190) return finish();
      if(!settled){
        turn.currentTime = Math.min(1040,elapsed);
        settled = elapsed >= 1040;
      }
      const progress = settled ? 1 : turn.effect?.getComputedTiming().progress ?? 0;
      paint?.(elapsed/1000, progress);
      frame=requestAnimationFrame(draw);
    }
    reduced.addEventListener("change",finish);
    frame=requestAnimationFrame(draw);
    return cleanup;
  },[]);

  return finished ? null : <canvas ref={canvas} className="flame-reveal" aria-hidden="true"/>;
}
