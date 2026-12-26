import {playback} from './playback';

class FigureSequence extends HTMLElement {
  private controller?:ReturnType<typeof playback>;
  connectedCallback(){
    if(this.controller)return;
    const delegation=this.dataset.kind==='delegation';
    const targets=delegation
      ? [...this.querySelectorAll<HTMLElement>('.hc-flow-steps li')]
      : ['.hc-lane-codex .hc-node','.hc-lane-codex .hc-destination','.hc-lane-cloud .hc-node','.hc-lane-cloud .hc-destination','.hc-role.hc-blue','.hc-role.hc-purple','.hc-lane-local .hc-node','.hc-lane-local .hc-destination'].map(s=>this.querySelector<HTMLElement>(s)!);
    const notes=delegation ? [
      'Default: the task enters the workspace. No child sessions are created.',
      'Savant 1.5 handles the task in the parent Build session.',
      'The same Build session edits the source and runs tests. Child sessions: 0.',
      'The controller grades the permitted source against public and hidden tests.',
      'Explicit delegation: the prompt requires implementation and review handoffs.',
      'Savant 1.5 starts the parent Build session and prepares the implementation handoff.',
      'Implementation child created: DeepSeek v4.1 Flash 1214 Ultrafast. One child created so far.',
      'After implementation, the Inkling 2 Small review child is created. Two children created in total.',
      'Savant 1.5 integrates the findings and runs tests in the parent session.',
      'The controller grades the result. The estimate includes the parent and both children. This is a schematic sequence, not a timed replay.',
    ] : [
      'Subscription path: Codex is the workspace-facing coding agent.',
      'The benchmark Codex workflow uses GPT-6 Astra through the subscription.',
      'Separate metered path: OpenCode runs the Savant 1.5 Build agent.',
      'OpenCode accesses hosted models through its native Vercel AI Gateway provider.',
      'Optional implementation role: OpenCode can create a DeepSeek v4.1 Flash 1214 Ultrafast child. The default benchmark did not do this.',
      'Optional review role: Inkling 2 Small. Role decisions belong to OpenCode; Gateway supplies inference.',
      'Separate local path: T3 Flight Mode provides the interface. This is an experimental fallback.',
      'The local profile uses Ollama and Qwen3 4B Instruct 2507. Brain stays alongside these paths; no benchmark memory integration is asserted.',
    ];
    let previous=-1;
    const reset=()=>{
      targets.forEach(t=>t.classList.remove('hc-stage-active','hc-stage-pending','hc-stage-done','hc-agent-created'));
      this.querySelectorAll('.hc-packet').forEach(n=>n.remove());
      this.querySelectorAll<HTMLElement>('[data-child-count]').forEach(n=>n.textContent=n.dataset.childCount!);
      previous=-1;
    };
    this.controller=playback(this,notes,index=>{
      targets.forEach((t,i)=>{
        t.classList.toggle('hc-stage-active',i===index);
        t.classList.toggle('hc-stage-pending',i>index);
        t.classList.toggle('hc-stage-done',i<index);
        t.classList.toggle('hc-agent-created',delegation && (i===6 || i===7) && i<=index);
      });
      if(delegation){
        this.querySelector<HTMLElement>('[data-child-count="2"]')!.textContent=String(index<6?0:index===6?1:2);
        const circle=targets[index].querySelector('.hc-step-dot')!;
        this.controller!.animate(circle,[{transform:'scale(.65)',opacity:.3},{transform:'scale(1)',opacity:1}],{duration:180,easing:'ease-out'});
        if(previous>=0 && targets[previous].parentElement===targets[index].parentElement){
          const lane=targets[index].closest<HTMLElement>('.hc-flow-lane')!;
          const a=targets[previous].querySelector('.hc-step-dot')!.getBoundingClientRect();
          const b=circle.getBoundingClientRect();const base=lane.getBoundingClientRect();
          const packet=document.createElement('span');packet.className='hc-packet';packet.setAttribute('aria-hidden','true');lane.append(packet);
          this.controller!.animate(packet,[{transform:`translate(${a.x+a.width/2-base.x}px,${a.y+a.height/2-base.y}px)`,opacity:1},{transform:`translate(${b.x+b.width/2-base.x}px,${b.y+b.height/2-base.y}px)`,opacity:0}],{duration:300,easing:'ease-in-out',fill:'forwards'});
          setTimeout(()=>packet.remove(),325);
        }
      }else{
        this.controller!.animate(targets[index],[{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:175,easing:'ease-out'});
      }
      previous=index;
    },reset,delegation?1200:1250);
    window.addEventListener('resize',this.onResize);
  }
  private onResize=()=>{this.controller?.restore();};
  disconnectedCallback(){this.controller?.destroy();this.controller=undefined;window.removeEventListener('resize',this.onResize);}
}
if(!customElements.get('figure-sequence'))customElements.define('figure-sequence',FigureSequence);
