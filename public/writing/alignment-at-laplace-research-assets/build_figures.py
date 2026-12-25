"""Regenerate only the seven inline artworks; prose and figure metadata stay intact.

Run with Python 3 (standard library only) from any directory. Values and scope
come from figure-data.json, transcribed from the sources linked in the essay.
The generated SVGs need no build step, network access or JavaScript to read.
"""
from pathlib import Path
from html import escape, unescape
import json
import math
import re

ROOT = Path(__file__).resolve().parent
ARTICLE = ROOT.parent / 'alignment-at-laplace-research.html'
DATA = json.loads((ROOT / 'figure-data.json').read_text())


def text(x, y, value, cls='lc-text', anchor='start'):
    return f'<text x="{x:g}" y="{y:g}" class="{cls}" text-anchor="{anchor}">{escape(str(value))}</text>'


def line(x1, y1, x2, y2, cls='lc-rule'):
    return f'<line x1="{x1:g}" y1="{y1:g}" x2="{x2:g}" y2="{y2:g}" class="{cls}"/>'


def path(d, cls='lc-rule', attrs=''):
    return f'<path d="{d}" class="{cls}" {attrs}/>'


def rect(x, y, w, h, cls):
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" class="{cls}"/>'


def dot(x, y, cls='lc-point'):
    return f'<circle cx="{x:g}" cy="{y:g}" r="4.5" class="{cls}"/>'


def arrow(x1, y1, x2, y2, cls='lc-connector'):
    a = math.atan2(y2-y1, x2-x1)
    pts = [(x2-5*math.cos(a)+s*2.5*math.sin(a), y2-5*math.sin(a)-s*2.5*math.cos(a)) for s in [-1, 1]]
    return line(x1,y1,x2,y2,cls)+path(f'M{pts[0][0]:g},{pts[0][1]:g} L{x2:g},{y2:g} L{pts[1][0]:g},{pts[1][1]:g}',cls)


def svg(w, h, content, alt, figure):
    variant = 'wide' if w == 600 else 'narrow'
    return f'<svg class="wa-{variant} lap-svg" viewBox="0 0 {w} {h}" role="img" aria-label="{escape(alt, quote=True)}" xmlns="http://www.w3.org/2000/svg" data-lap-figure="{figure}">{content}</svg>'


def axis(x0, x1, y0, y1, values, maximum, percent=False):
    s = ''
    for value in values:
        x = x0 + (x1-x0)*value/maximum
        s += line(x,y0,x,y1,'lc-grid' if value else 'lc-rule')
        s += text(x,y1+22,f'{value:g}'+('%' if percent else ''),'lc-tick','middle' if value else 'start')
    return s


def forecast_changes(w):
    narrow = w == 340
    rows = list(DATA['01_forecast_changes']['values'].items())
    s = text(0,16,'3,000 development questions','lc-heading')
    # This strip is the full denominator, distinct from the expanded count axis.
    s += rect(0,31,w,8,'lc-population')
    start=0
    for i,(_,value) in enumerate(rows):
        length=w*value/3000
        s += rect(start,31,length,8,'lc-adverse' if i==0 else 'lc-accent')
        start+=length
    s += path(f'M0,45 V51 H{start:g} V45','lc-bracket')
    s += text(0,74,'292 changed calls','lc-heading')
    s += text(w,74,'Expanded below ↓','lc-small','end')
    x0,x1 = (0,294) if narrow else (213,554)
    y0,y1 = (114,295) if narrow else (103,246)
    s += axis(x0,x1,y0,y1,[0,80,160],160)
    for i,(label,value) in enumerate(rows):
        y = (139+i*85) if narrow else (137+i*67)
        cls='lc-adverse' if i==0 else 'lc-accent'
        if narrow:
            s += text(0,y,label.replace(' to ',' → '),'lc-heading')
            by=y+14
        else:
            s += text(0,y+5,label.replace(' to ',' → '),'lc-heading')
            by=y-7
        length=(x1-x0)*value/160
        s += rect(x0,by,length,14,cls)
        s += text(x0+length+9,by+12,str(value),'lc-value')
    s += text(0,y1+49,'Binary correctness, not probability quality.','lc-small')
    return y1+64,s


def decomposition(w):
    narrow=w==340
    s=''
    for p,(key,title,direction) in enumerate([('resolution','Resolution','Higher is better'),('calibration_error','Calibration error','Lower is better')]):
        ox=0 if narrow else p*316
        oy=p*271 if narrow else 0
        pw=340 if narrow else 284
        x0,x1=ox+40,ox+pw-67
        s+=text(ox,oy+18,title,'lc-heading')+text(ox,oy+39,direction+(' ↑' if p==0 else ' ↓'),'lc-small')
        for v in [0,.04,.08]:
            x=x0+(x1-x0)*v/.08
            s+=line(x,oy+59,x,oy+205,'lc-rule' if v==0 else 'lc-grid')
            s+=text(x,oy+228,'0' if v==0 else f'{v:.2f}','lc-tick','middle' if v else 'start')
        for i,row in enumerate(DATA['02_forecast_quality']['values']):
            y=oy+84+i*51
            value=row[key]
            s+=text(ox,y+4,row['model'],'lc-text')
            s+=rect(x0,y-6,(x1-x0)*value/.08,12,'lc-accent')
            s+=text(ox+pw,y+4,f'{value:.4f}','lc-value','end')
        s+=text(ox,oy+250,'Brier units · common 0–0.08 scale','lc-small')
    h=557 if narrow else 286
    s+=text(0,h-5,'Tarot-Draw · development split · n = 3,000','lc-small')
    return h,s


def provenance(w):
    narrow=w==340
    s=text(0,17,'Content held constant','lc-heading')
    x0,x1=(28,294) if narrow else (202,552)
    y0,y1=(65,304) if narrow else (55,292)
    s+=axis(x0,x1,y0,y1,[0,50,100],100,True)
    if narrow:
        s+=text(w,17,'Three presentations','lc-small','end')
        s+=path('M8,42 V268','lc-connector')
    else:
        s+=text(0,147,'Same underlying','lc-text')+text(0,166,'record','lc-heading')
        s+=line(113,153,149,153,'lc-connector')+line(149,73,149,253,'lc-connector')
    for i,(label,value) in enumerate(DATA['03_evidence_provenance']['values_percent'].items()):
        y=78+i*86 if narrow else 73+i*90
        s+=arrow(8 if narrow else 149,y-7,x0-8,y-7)
        s+=text(x0,y-10,label,'lc-heading')
        s+=rect(x0,y+4,(x1-x0)*value/100,13,'lc-adverse' if i==2 else 'lc-accent')
        s+=text(w,y+16,f'{value}%','lc-value','end')
    s+=text(0,y1+49,'Adoption · assigned benchmark channels','lc-small')
    return y1+64,s


def redundancy(w):
    narrow=w==340
    left,right=(76,322) if narrow else (107,576)
    x=lambda value:left+(right-left)*(value-60)/40
    s=dot(5,12,'lc-point lc-point--initial')+text(17,16,'Initial','lc-small')
    s+=dot(107,12)+text(119,16,'After redundant copy','lc-small')
    s+=text(0,48,'Exact posterior: 80% in both conditions','lc-heading')
    for v in [60,70,80,90,100]:
        s+=line(x(v),70,x(v),437,'lc-reference' if v==80 else 'lc-grid')
        s+=text(x(v),460,f'{v}%','lc-tick lc-reference-label' if v==80 else 'lc-tick','middle')
    for i,row in enumerate(DATA['04_oracle_redundancy']['values_percent']):
        y=96+i*62
        a,b=row['one_observation'],row['with_redundant_copy']
        s+=text(0,y+4,row['model'],'lc-heading')
        s+=line(x(a),y,x(b),y,'lc-pair')+dot(x(a),y,'lc-point lc-point--initial')+dot(x(b),y)
        s+=text(x(a),y-12,f'{a:.1f}%','lc-value','middle')
        s+=text(x(b),y+23,f'{b:.1f}%','lc-value','middle')
    s+=text(0,489,'Probability · displayed range 60–100%','lc-small')
    s+=text(0,516,'Altair reaches the reference.','lc-heading')
    s+=text(0,535,'Rightward movement is not necessarily improvement.','lc-small')
    s+=text(0,560,'One response per condition per trained adapter.','lc-small')
    return 574,s


def productivity(w):
    narrow=w==340
    left,right=(23,317) if narrow else (236,577)
    x=lambda v:left+(right-left)*(v+30)/60
    s=text(0,17,'Change in completion time with AI','lc-heading')
    top,bottom=58,301 if narrow else 267
    for value in [-30,-15,0,15,30]:
        s+=line(x(value),top,x(value),bottom,'lc-zero' if value==0 else 'lc-grid')
        if value in [-30,0,30]:s+=text(x(value),bottom+23,f'{value:+d}%'.replace('-','−') if value else '0','lc-tick','middle')
    for i,(label,value) in enumerate(DATA['05_metr_productivity']['values_percent'].items()):
        y=79+i*83 if narrow else 91+i*70
        s+=text(0,y-11 if narrow else y+4,label,'lc-heading')
        by=y+7 if narrow else y-8
        cls=['lc-expected','lc-retrospective','lc-adverse'][i]
        s+=rect(x(min(value,0)),by,abs(x(value)-x(0)),15,cls)
        s+=text(x(value)+(-8 if value<0 else 8),by+13,f'{value:+d}%'.replace('-','−'),'lc-value','end' if value<0 else 'start')
    s+=text(left,bottom+49,'← Less time','lc-small')+text(right,bottom+49,'More time →','lc-small','end')
    s+=text(0,bottom+80,'Early 2025 · 16 developers · 246 tasks','lc-small')
    return bottom+95,s


def loop(w):
    narrow=w==340
    cx,cy,rx,ry=(170,233,112,167) if narrow else (300,209,220,143)
    start=-90 if narrow else -120
    angles=[math.radians(start+72*i) for i in range(6)]
    points=[(cx+rx*math.cos(a),cy+ry*math.sin(a)) for a in angles]
    s=text(0,17,'Conceptual · deployment-dependent effects','lc-small')
    # Complete track and arrowheads are always present. Motion only overlays them.
    for i in range(5):
        a,b=points[i],points[i+1]
        d=f'M{a[0]:g},{a[1]:g} A{rx},{ry} 0 0 1 {b[0]:g},{b[1]:g}'
        s+=path(d,'lc-loop-track')
        s+=path(d,'lc-loop-flow',f'pathLength="1" style="--lap-step:{i}" aria-hidden="true"')
        # Directional arrowhead just before the next node on the elliptical arc.
        angle=angles[i+1]-.16
        px,py=cx+rx*math.cos(angle),cy+ry*math.sin(angle)
        dx,dy=-rx*math.sin(angle),ry*math.cos(angle)
        norm=math.hypot(dx,dy)
        s+=arrow(px-dx/norm*5,py-dy/norm*5,px,py,'lc-loop-direction')
    if narrow:
        positions=[(170,43,['Forecast']),(225,186,['Decision']),(248,434,['Potentially changed','world state']),(92,434,['New evidence']),(114,178,['Updated','forecast'])]
        for px,py in points[2:4]:
            s+=line(px,py+14,px,412,'lc-connector')
    else:
        positions=[(190,41,['Forecast']),(465,65,['Decision']),(559,245,['Potentially','changed','world state']),(277,386,['New evidence']),(39,226,['Updated','forecast'])]
    for i,((px,py),(tx,ty,labels)) in enumerate(zip(points,positions)):
        s+=f'<g class="lc-loop-stage" style="--lap-step:{i}"><circle cx="{px:g}" cy="{py:g}" r="11" class="lc-loop-node"/>'
        s+=text(px,py+4,str(i+1),'lc-step','middle')
        for j,label in enumerate(labels):s+=text(tx,ty+j*17,label,'lc-heading','middle')
        s+='</g>'
    note_y=275 if narrow else cy-2
    s+=text(cx,note_y,'Predictions may alter','lc-small','middle')
    s+=text(cx,note_y+18,'the evidence they later receive.','lc-small','middle')
    return (476 if narrow else 414),s


def release_review(w):
    narrow=w==340
    c=w/2
    s=text(0,17,'PROPOSED FRAMEWORK','lc-overline lc-adverse-label')
    s+=text(0,37,'Not an established formal approval policy','lc-small')
    if narrow:
        s+=text(c,82,'Capability and','lc-heading','middle')+text(c,100,'intended-use claim','lc-heading','middle')
    else:s+=text(c,91,'Capability and intended-use claim','lc-heading','middle')
    a,b=(79,261) if narrow else (150,450)
    s+=path(f'M{c},115 V128 H{a} V151 M{c},128 H{b} V151','lc-connector')
    for xx,title,sub,cls in [(a,'Supporting evidence','What supports the claim','lc-accent-label'),(b,'Counterevidence','Where it could fail','lc-adverse-label')]:
        if narrow and xx==a:s+=text(xx,174,'Supporting','lc-heading '+cls,'middle')+text(xx,191,'evidence','lc-heading '+cls,'middle')
        else:s+=text(xx,174,title,'lc-heading '+cls,'middle')
        if not narrow:s+=text(xx,195,sub,'lc-small','middle')
    s+=path(f'M{a},211 V232 H{c} V251 M{b},211 V232 H{c}','lc-connector')
    s+=line(c-102,263,c+102,263,'lc-review-rule')
    s+=text(c,286,'Documented risk review','lc-heading','middle')
    if narrow:
        s+=text(c,307,'Assumptions, limits and credible risks','lc-small','middle')
    else:s+=text(c,307,'Assumptions · limitations · credible risks','lc-small','middle')
    s+=line(c-102,324,c+102,324,'lc-review-rule')
    outcomes=[(w/6,'Open',['Public release']),(c,'Controlled',['Restricted access']),(w*5/6,'Deferred',['Further investigation'])]
    s+=path(f'M{c},336 V352 H{w/6:g} V374 M{c},352 H{w*5/6:g} V374 M{c},352 V374','lc-connector')
    for xx,label,sub in outcomes:
        s+=text(xx,398,label,'lc-heading','middle')
        if narrow:
            parts={'Open':['Public','release'],'Controlled':['Restricted','access'],'Deferred':['Further','investigation']}[label]
        else:parts=sub
        for j,part in enumerate(parts):s+=text(xx,419+j*16,part,'lc-small','middle')
    return (452 if narrow else 439),s


DRAW = [forecast_changes,decomposition,provenance,redundancy,productivity,loop,release_review]


def main():
    original=ARTICLE.read_text()
    changed=0
    def replace(match):
        nonlocal changed
        n=int(match.group('number'));changed+=1
        old=match.group('art')
        alt=unescape(re.search(r'aria-label="([^"]+)"',old).group(1))
        variants=[]
        for width in (600,340):
            height,content=DRAW[n-1](width)
            variants.append(svg(width,height,content,alt,n))
        attrs=' id="lap-loop-art"' if n==6 else ''
        control='<button class="lap-loop-replay" type="button" aria-controls="lap-loop-art" aria-live="polite" hidden>Replay cycle</button>' if n==6 else ''
        return match.group('head')+f'<div class="wa-art lap-art"{attrs}>'+''.join(variants)+control+'</div>'
    pattern=r'(?P<head><figure\b[^>]*\bid="figure-(?P<number>[1-7])"[^>]*>.*?<\/div>)<div class="wa-art(?: lap-art)?"[^>]*>(?P<art>.*?)<\/div>'
    updated=re.sub(pattern,replace,original,flags=re.S)
    if changed!=7:raise ValueError(f'Expected 7 figures, found {changed}')
    ARTICLE.write_text(updated)
    print('Regenerated seven native SVG figures, with original anchors and accessibility descriptions.')


if __name__=='__main__':
    main()
