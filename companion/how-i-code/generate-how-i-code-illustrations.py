#!/usr/bin/env python3
"""Generate original, data-driven technical illustrations from figure-data.json."""
import argparse, json, math, pathlib, xml.etree.ElementTree as ET
from html import escape
p=argparse.ArgumentParser()
p.add_argument("data",type=pathlib.Path)
p.add_argument("--out",type=pathlib.Path,default=pathlib.Path(__file__).parent/"src/components/how-i-code/editorial")
a=p.parse_args(); a.out.mkdir(parents=True,exist_ok=True)
d=json.loads(a.data.read_text()); gs=d["groups"]
assert len(gs)==6 and all(g["n"]==g["passed"]==6 and len(g["observations"])==6 for g in gs)
assert len({g["key"] for g in gs})==6
assert len(d["tasks"])==6 and all({o["task"] for o in g["observations"]}==set(d["tasks"]) for g in gs)
assert math.isclose(sum(g["total"] or 0 for g in gs),d["total_estimated_usd"],abs_tol=1e-9)
assert sum(g["cost"] is not None for g in gs)==5
lookup={g["key"]:g for g in gs}
normal=lookup["opencode-default"]; forced=lookup["opencode-explicit-delegation"]
assert all(o["children"]==0 for o in normal["observations"]) and all(o["children"]==2 for o in forced["observations"])
# Single accent; no alarm colors for a successful run.
ink="#242424"; sub="#686868"; muted="#8b8b8b"; line="#dedfe2"; axis="#a8aab0"; accent="#3658a6"; soft="#edf1f9"; gray="#f6f6f5"
STYLE=f"""text{{font-family:Inter,system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif;fill:{ink};font-size:14px;font-variant-numeric:tabular-nums}} .small{{font-size:12px;fill:{sub}}}.tiny{{font-size:11px;fill:{sub}}}.label{{font-weight:600}}.accent{{fill:{accent}}}.dim{{fill:{sub}}}.node{{stroke:{axis};fill:white;stroke-width:1}}.node-focus{{stroke:{accent};fill:{soft};stroke-width:1}}.rule{{stroke:{line};stroke-width:1}}.axis{{stroke:{axis};stroke-width:1}}.edge{{stroke:#858891;fill:none;stroke-width:1.25}}.focus-edge{{stroke:{accent};fill:none;stroke-width:1.35}}.note{{font-size:12px;fill:{sub}}}.range{{stroke:#c6c8ce;stroke-width:2}}.dot{{fill:#737780;stroke:white;stroke-width:.8}}.focus-dot{{fill:{accent};stroke:white;stroke-width:.8}}.mean{{stroke:{ink};stroke-width:2}}.focus-mean{{stroke:{accent};stroke-width:2.5}} .neutral-bar{{fill:#a0a3ab}}.accent-bar{{fill:{accent}}}"""
class Fig:
 def __init__(self,name,w,h,title,desc):
  self.name=name; self.w=w; self.h=h; self.s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-labelledby="{name}-title {name}-desc"><title id="{name}-title">{escape(title)}</title><desc id="{name}-desc">{escape(desc)}</desc><style>{STYLE}</style><defs><marker id="{name}-a" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#858891"/></marker><marker id="{name}-b" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="{accent}"/></marker></defs>']
 def t(self,x,y,s,c="",anchor="start"):
  self.s.append(f'<text x="{x:.2f}" y="{y:.2f}" class="{c}" text-anchor="{anchor}">{escape(str(s))}</text>')
 def rect(self,x,y,w,h,c="node",r=4):
  self.s.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{r}" class="{c}"/>')
 def l(self,x,y,x2,y2,c="rule"):
  self.s.append(f'<line x1="{x:.2f}" y1="{y:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" class="{c}"/>')
 def path(self,pts,focus=False,arrow=True):
  path=" ".join(("M" if i==0 else "L")+f"{x:.2f} {y:.2f}" for i,(x,y) in enumerate(pts))
  mark=f' marker-end="url(#{self.name}-{"b" if focus else "a"})"' if arrow else ""
  self.s.append(f'<path d="{path}" class="{"focus-edge" if focus else "edge"}"{mark}/>')
 def circ(self,x,y,r,c,tooltip=None,fields=None):
  attrs=''.join(f' data-{k}="{escape(str(v),quote=True)}"' for k,v in (fields or {}).items())
  self.s.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r}" class="{c}"{attrs}>'+(f'<title>{escape(tooltip)}</title>' if tooltip else '')+'</circle>')
 def node(self,x,y,w,h,title,detail="",focus=False):
  self.rect(x,y,w,h,"node-focus" if focus else "node")
  if detail:
   self.t(x+11,y+h/2-3,title,"label accent" if focus else "label")
   self.t(x+11,y+h/2+13,detail,"small")
  else:self.t(x+11,y+h/2+5,title,"label accent" if focus else "label")
 def write(self):
  self.s.append("</svg>"); out=a.out/(self.name+".svg");out.write_text("\n".join(self.s)+"\n");ET.parse(out)

def stack(wide):
 desc="Independent paths from the developer workspace: Codex subscription to GPT-6 Astra; hosted OpenCode uses Vercel AI Gateway for Savant Build, DeepSeek fast-engineer and Inkling deep-reviewer; experimental T3 Flight Mode uses local Ollama and Qwen. Brain is a separate persistent memory layer; no benchmark integration is asserted."
 if wide:
  f=Fig("stack-wide",720,326,"Coding environment",desc)
  for x,s in [(12,"Workspace"),(154,"Agent / interface"),(337,"Inference access"),(509,"Model / role")]:f.t(x,15,s,"small")
  f.node(12,115,113,47,"Developer","workspace")
  # Independent branch, not a sequence of products.
  f.path([(125,139),(137,139),(137,52),(151,52)])
  f.path([(125,139),(151,139)],True)
  f.path([(125,139),(137,139),(137,249),(151,249)])
  f.node(154,29,160,46,"Codex","Subscription")
  f.node(509,29,199,46,"GPT-6 Astra","Benchmark model")
  f.path([(314,52),(506,52)])
  f.node(154,115,160,48,"OpenCode","Build / routing",True)
  f.node(337,115,149,48,"Vercel AI Gateway","Metered access",True)
  f.path([(314,139),(334,139)],True)
  model_rows=[(87,"Savant 1.5","Build / generalist"),(134,"DeepSeek Flash","fast-engineer"),(181,"Inkling 2 Small","deep-reviewer")]
  # Gateway supplies access; OpenCode owns role selection.
  f.path([(486,139),(496,139),(496,106),(506,106)],True)
  f.path([(486,139),(496,139),(496,153),(506,153)],True)
  f.path([(486,139),(496,139),(496,200),(506,200)],True)
  for y,name,detail in model_rows:f.node(509,y,199,38,name,detail,True)
  f.l(154,224,708,224)
  f.node(154,232,160,38,"T3 Flight Mode","Experimental")
  f.node(337,232,149,38,"Ollama","Local inference")
  f.node(509,232,199,38,"Qwen3 4B Instruct","On the Mac · Q4_K_M")
  f.path([(314,251),(334,251)]);f.path([(486,251),(506,251)])
  f.l(12,285,708,285);f.t(12,306,"Brain","label");f.t(75,306,"Persistent engineering memory","small");f.t(708,306,"Separate context layer","small","end")
 else:
  f=Fig("stack-narrow",350,478,"Coding environment",desc)
  f.node(10,10,330,36,"Developer / workspace")
  f.path([(26,46),(26,374)],arrow=False)
  f.t(43,66,"Subscription","small"); f.path([(26,93),(40,93)])
  f.node(43,75,127,38,"Codex");f.node(192,75,148,38,"GPT-6 Astra")
  f.path([(170,94),(189,94)])
  f.t(43,138,"Metered cloud","small")
  f.path([(26,164),(40,164)],True); f.node(43,146,127,42,"OpenCode","Build / routing",True)
  f.node(192,146,148,42,"AI Gateway","Vercel",True);f.path([(170,167),(189,167)],True)
  f.path([(266,188),(266,199),(182,199),(182,215)],True)
  f.rect(43,218,297,104,"node-focus")
  for i,(name,role) in enumerate([("Savant 1.5","Build"),("DeepSeek Flash","fast-engineer"),("Inkling 2 Small","deep-reviewer")]):
   y=242+i*31;f.t(54,y,name,"label accent");f.t(330,y,role,"small","end")
   if i<2:f.l(54,y+10,330,y+10)
  f.t(43,347,"Experimental local path","small"); f.path([(26,374),(40,374)])
  f.node(43,356,127,38,"T3 Flight Mode");f.node(192,356,148,38,"Ollama + Qwen")
  f.path([(170,375),(189,375)]);f.t(192,409,"Qwen3 4B · on the Mac","small")
  f.l(10,427,340,427);f.t(10,448,"Brain","label");f.t(10,465,"Persistent memory · separate context layer","small")
 f.write()

short={"DeepSeek":"DeepSeek Flash","Inkling":"Inkling 2 Small","OpenCode default":"Savant · default","Savant":"Savant · solo","Codex":"Codex · GPT-6 Astra","Explicit delegation":"Forced delegation"}
def latency(wide):
 desc="All six workflows passed all six tasks. Each dot is one task's wall-clock seconds, and the vertical mark is the mean. "+ "; ".join(f'{short[g["name"]]}: mean {g["mean"]:.2f}s' for g in gs)
 w,h=(720,300) if wide else (350,415)
 f=Fig("latency-"+("wide" if wide else "narrow"),w,h,"Paired task latency",desc)
 left,right=(177,636) if wide else (10,340); top=47 if wide else 78
 row=37 if wide else 53; bottom=top+5*row+22
 x=lambda v:left+(right-left)*v/110
 f.t(10,17,"All workflows: 6/6 tasks passed","label")
 ly=14 if wide else 34
 f.circ(w-143,ly,4,"dot");f.t(w-133,ly+4,"Task","small");f.l(w-76,ly-8,w-76,ly+6,"mean");f.t(w-65,ly+4,"Mean","small")
 for tick in range(0,101,20):
  if wide:f.l(x(tick),top-17,x(tick),bottom,"rule")
  else:
   for i in range(6):f.l(x(tick),top+i*row-13,x(tick),top+i*row+14,"rule")
  f.t(x(tick),bottom+16,tick,"small","middle")
 for i,g in enumerate(gs):
  y=top+i*row; highlight=g["name"]=="DeepSeek"; c="accent label" if highlight else "label"
  if wide:
   f.t(10,y+5,short[g["name"]],c);f.t(w-8,y+5,f'{g["mean"]:.2f} s',c,"end")
  else:
   f.t(10,y-18,short[g["name"]],c);f.t(w-8,y-18,f'{g["mean"]:.2f} s',c,"end")
   # Clear grid behind labels with labels moved into their own row; row plotting baseline is below label.
  f.l(x(g["minimum"]),y,x(g["maximum"]),y,"range")
  obs=sorted(g["observations"],key=lambda o:o["seconds"])
  offsets=[0,-8,8,-13,13,0] if wide else [0,-6,6,-9,9,0]
  for j,o in enumerate(obs):
   f.circ(x(o["seconds"]),y+offsets[j],4 if wide else 3.6,"focus-dot" if highlight else "dot",f'{o["task"]}: {o["seconds"]:.3f} s',{"workflow":g["key"],"task":o["task"],"seconds":o["seconds"]})
  f.l(x(g["mean"]),y-(13 if wide else 10),x(g["mean"]),y+(13 if wide else 10),"focus-mean" if highlight else "mean")
 f.t((left+right)/2,h-10,"End-to-end wall time (seconds)","small","middle");f.write()

def cost(wide):
 paid=[g for g in gs if g["cost"] is not None]
 desc="Mean latency versus estimated cost in cents for five OpenCode workflows. "+ "; ".join(f'{short[g["name"]]}: {g["mean"]:.2f} seconds and {g["cost"]*100:.3f} cents' for g in paid)+". All passed six tasks; Codex omitted because its cost is unknown."
 w,h=(720,320) if wide else (350,355)
 f=Fig("cost-"+("wide" if wide else "narrow"),w,h,"Cost versus latency",desc)
 left,right,top,bottom=(52,695,32,274) if wide else (37,337,35,297)
 x=lambda v:left+(right-left)*v/85
 y=lambda v:bottom-(bottom-top)*v/2.1
 f.t(7,16,"Estimated cost per task (¢)","small")
 for t in [0,.5,1,1.5,2]:
  f.l(left,y(t),right,y(t),"rule");f.t(left-10,y(t)+4,f"{t:.1f}","small","end")
 for t in [0,20,40,60,80]:
  f.l(x(t),top,x(t),bottom,"rule");f.t(x(t),bottom+17,t,"small","middle")
 f.l(left,top,left,bottom,"axis");f.l(left,bottom,right,bottom,"axis")
 for g in paid:
  cx,cy=x(g["mean"]),y(g["cost"]*100)
  best=g["name"] in ("DeepSeek","OpenCode default")
  key=g["name"]
  if wide:
   settings={"DeepSeek":(cx+13,cy-29,"start"),"Inkling":(cx+40,cy+9,"start"),"OpenCode default":(cx-17,cy-23,"end"),"Savant":(cx+20,cy-25,"start"),"Explicit delegation":(cx-14,cy-20,"end")}
  else:
   settings={"DeepSeek":(cx+8,cy-32,"start"),"Inkling":(cx+52,cy+5,"start"),"OpenCode default":(cx-8,cy-31,"end"),"Savant":(cx+13,cy-13,"start"),"Explicit delegation":(cx-7,cy-22,"end")}
  tx,ty,anchor=settings[key]
  names={"DeepSeek":"DeepSeek · fastest","OpenCode default":"Default · lowest cost","Savant":"Savant solo","Inkling":"Inkling","Explicit delegation":"Forced delegation"}
  name=names[key]
  if not wide and key=="OpenCode default":name="Default"
  if not wide and key=="DeepSeek":name="DeepSeek"
  lead_x=tx+(-3 if anchor=="end" else 3)
  f.path([(cx,cy),(lead_x,ty+(4 if ty<cy else -9))],best,False)
  f.circ(cx,cy,5.8,"focus-dot" if best else "dot",fields={"workflow":g["key"],"mean":g["mean"],"cost":g["cost"]})
  f.t(tx,ty,name,"label accent" if best else "label",anchor)
  f.t(tx,ty+14,f'{g["cost"]*100:.3f}¢ · {g["mean"]:.2f}s',"small",anchor)
 f.t((left+right)/2,h-9,"Mean wall time (seconds)","small","middle");f.write()

def delegation(wide):
 ng,fg=normal,forced
 desc=f"Natural routing: zero child sessions. Forced routing: DeepSeek implementation then Inkling review, then parent integration. Both passed 6/6. Mean times {ng['mean']:.2f} and {fg['mean']:.2f}s; estimates {ng['cost']*100:.3f} and {fg['cost']*100:.3f} cents."
 w,h=(720,348) if wide else (350,493)
 f=Fig("delegation-"+("wide" if wide else "narrow"),w,h,"One task, two execution paths",desc)
 if wide:
  f.t(10,14,"Workflow","small");f.t(132,14,"Agent sessions","small");f.t(558,14,"Grader","small");f.t(709,14,"Solved","small","end")
  for row,y in [("Default",26),("Forced",101)]:
   select=row=="Forced"
   f.t(10,y+19,row,"label accent" if select else "label");f.t(10,y+35,"Two children" if select else "No children","small")
   f.rect(132,y,382,44,"node-focus" if select else "node")
   f.t(144,y+18,"Savant","label accent" if select else "label");f.t(144,y+34,"Build · parent session","small")
   f.t(502,y+27,"Integrate + test" if select else "Edit + test","label","end")
   f.path([(514,y+22),(555,y+22)],select);f.node(558,y,108,44,"Both suites","Public + hidden")
   f.t(709,y+27,"6/6","label","end")
  f.l(10,84,709,84)
  f.path([(158,145),(158,185),(188,185)],True);f.t(167,162,"delegate","tiny accent")
  f.node(191,167,133,37,"DeepSeek","Implement",True)
  f.path([(324,185),(345,185)],True);f.node(348,167,115,37,"Inkling","Review",True)
  f.path([(463,185),(488,185),(488,148)],True);f.t(496,162,"return","tiny accent")
  f.t(709,212,"Schematic · not a time scale","tiny","end"); f.l(10,225,709,225)
  panels=[(10,350,"Mean wall time","s",ng["mean"],fg["mean"],3.12,2),(372,709,"Mean estimated cost","¢",ng["cost"]*100,fg["cost"]*100,118,3)]
  for l,r,head,unit,n,g,scale,dec in panels:
   f.t(l,249,head,"label");f.t(r,249,f"{g/n:.2f}×","label accent","end")
   for j,(label,v,style) in enumerate([("Default",n,"neutral-bar"),("Forced",g,"accent-bar")]):
    yy=266+j*30;f.t(l,yy+11,label,"small");f.rect(l+60,yy,v*scale,13,style,1);f.t(l+66+v*scale,yy+11,f"{v:.{dec}f}{' s' if unit=='s' else '¢'}","label accent" if j else "label")
  f.l(360,239,360,315);f.t(10,337,"Equal observed correctness · estimates include all descendant sessions.","small")
 else:
  f.t(10,15,"Default · no children","label")
  f.node(10,26,198,44,"Savant","Edit + test")
  f.path([(208,48),(226,48)]);f.node(229,26,111,44,"Grader","6/6 passed")
  f.l(10,84,340,84)
  f.t(10,105,"Forced · two child sessions","label accent")
  f.rect(10,117,198,44,"node-focus");f.t(21,135,"Savant","label accent");f.t(21,151,"Integrate + test","small")
  f.path([(208,139),(226,139)],True);f.node(229,117,111,44,"Grader","6/6 passed")
  f.path([(24,161),(24,197),(39,197)],True);f.node(42,179,115,39,"DeepSeek","Implement",True);f.path([(157,198),(174,198)],True);f.node(177,179,110,39,"Inkling","Review",True)
  f.path([(287,198),(311,198),(311,169),(191,169),(191,164)],True)
  f.t(340,237,"Schematic · not to time scale","tiny","end");f.l(10,249,340,249)
  for i,(head,unit,n,g,scale,dec) in enumerate([("Mean wall time","s",ng["mean"],fg["mean"],2.8,2),("Mean estimated cost","¢",ng["cost"]*100,fg["cost"]*100,109,3)]):
   y=273+i*98;f.t(10,y,head,"label");f.t(340,y,f"{g/n:.2f}×","label accent","end")
   for j,(label,v,style) in enumerate([("Default",n,"neutral-bar"),("Forced",g,"accent-bar")]):
    yy=y+10+j*29;f.t(10,yy+11,label,"small");f.rect(69,yy,v*scale,13,style,1);f.t(75+v*scale,yy+11,f"{v:.{dec}f}{' s' if unit=='s' else '¢'}","label accent" if j else "label")
  f.t(10,474,"Equal observed correctness; session-tree estimates.","small")
 f.write()

for wide in [True,False]:
 stack(wide);latency(wide);cost(wide);delegation(wide)
print(f"Generated 8 validated SVGs from {d['suite_hash']}")
