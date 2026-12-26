/** A finite walkthrough: one viewport-triggered play, then manual replay. No elapsed-time or performance simulation. */
export function playback(root: HTMLElement, steps: string[], render: (index: number) => void, reset: () => void, delay=1050) {
  const controls=root.querySelector<HTMLElement>('[data-playback]')!;
  const play=controls.querySelector<HTMLButtonElement>('[data-play]')!;
  const next=controls.querySelector<HTMLButtonElement>('[data-next]')!;
  const clear=controls.querySelector<HTMLButtonElement>('[data-reset]')!;
  const status=controls.querySelector<HTMLElement>('[data-narration]')!;
  const progress=controls.querySelector<HTMLElement>('[data-progress]')!;
  const overview=status.textContent!;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let used=false;
  let index=-1, running=false, timer:ReturnType<typeof setTimeout>|undefined;
  const animations=new Set<Animation>();
  const abort=new AbortController();
  const options={signal:abort.signal};
  function pause() {
    running=false;clearTimeout(timer);
    play.textContent=reduce.matches?'Step through':index===steps.length-1?'Replay':index<0?(used?'Replay':'Play'):'Continue';
    root.dataset.playing='false';
    animations.forEach(a=>a.pause());
  }
  function cancelAnimations(){animations.forEach(a=>a.cancel());animations.clear();}
  function advance(){
    cancelAnimations();
    index=(index+1)%steps.length;
    render(index);status.textContent=steps[index];progress.textContent=`${index+1} / ${steps.length}`;
    root.dataset.stage=String(index);
    if(index===steps.length-1) pause();
    else if(running) timer=setTimeout(advance,delay);
  }
  function start(){
    used=true;
    if(running){pause();return;}
    running=!reduce.matches;
    root.dataset.playing=String(running);
    play.textContent=running?'Pause':'Step through';
    advance();
  }
  function restore(){pause();cancelAnimations();index=-1;reset();delete root.dataset.stage;status.textContent=overview;progress.textContent='Overview';play.textContent=reduce.matches?'Step through':used?'Replay':'Play';}
  function animate(element:Element,frames:Keyframe[],timing:KeyframeAnimationOptions){
    if(reduce.matches)return;
    const animation=element.animate(frames,timing);animations.add(animation);
    animation.finished.then(()=>animations.delete(animation)).catch(()=>{});
  }
  play.addEventListener('click',start,options);
  next.addEventListener('click',()=>{used=true;pause();advance();},options);
  clear.addEventListener('click',()=>{used=true;restore();},options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},options);
  reduce.addEventListener('change',restore,options);
  const observer=new IntersectionObserver(entries=>{
    const entry=entries[0];
    if(!entry.isIntersecting){pause();return;}
    if(entry.intersectionRatio>=.35 && !used && !reduce.matches && !document.hidden){
      root.dataset.autoplayed='true';
      start();
    }
  },{threshold:[0,.35]});
  // A manual interaction takes precedence over the first automatic play.
  root.addEventListener('pointerdown',()=>{used=true;},options);
  root.addEventListener('keydown',()=>{used=true;},options);
  observer.observe(root);
  controls.hidden=false;restore();
  return {pause,restore,animate,destroy(){pause();cancelAnimations();observer.disconnect();abort.abort();}};
}
