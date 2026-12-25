"""Compare rendered HTML semantics to the pre-migration git revision."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess,json,re,argparse,hashlib
ROOT=Path(__file__).resolve().parents[1]
class Tokens(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.tokens=[]
    def handle_starttag(self,tag,attrs):self.tokens.append(('start',tag,sorted((k,'' if v is None else v) for k,v in attrs)))
    def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs);self.handle_endtag(tag)
    def handle_endtag(self,tag):
        if tag not in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}:self.tokens.append(('end',tag))
    def handle_data(self,data):
        normalized=re.sub(r'\s+',' ',data).strip()
        if normalized:self.tokens.append(('text',normalized))
def parse(text):
    parser=Tokens();parser.feed(text);return parser.tokens
manifest=json.loads((ROOT/'docs/migration-manifest.json').read_text())
failures=[]
# These publication surfaces intentionally change when Brain is published.
for asset in manifest['assets']:
    if asset['file'] in {'writing/feed.xml','sitemap.xml'}:continue
    assert hashlib.sha256((ROOT/'public'/asset['file']).read_bytes()).hexdigest()==asset['sha256'],asset['file']
for page in manifest['pages']:
    if page['file'] in {'index.html','writing/index.html'}:continue
    before=subprocess.check_output(['git','show',f"{manifest['source_commit']}:{page['file']}"],cwd=ROOT,text=True)
    after=(ROOT/'dist'/page['file']).read_text()
    a,b=parse(before),parse(after)
    if a!=b:
        i=next((i for i,(x,y) in enumerate(zip(a,b)) if x!=y),min(len(a),len(b)))
        failures.append({'page':page['file'],'index':i,'before':str(a[i:i+2])[:800],'after':str(b[i:i+2])[:800],'counts':[len(a),len(b)]})
(ROOT/'review').mkdir(exist_ok=True)
(ROOT/'review/content-comparison.json').write_text(json.dumps({'pages':len(manifest['pages']),'differences':failures},indent=2))
print(json.dumps(failures,indent=2) if failures else f"All {len(manifest['pages'])-2} unchanged pages preserve HTML elements, attributes, text, inline scripts and styles.")
raise SystemExit(bool(failures))
