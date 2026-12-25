"""Audit static same-site resource/link targets against both migrated and old trees."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlsplit,unquote
import json,subprocess
ROOT=Path(__file__).resolve().parents[1];DIST=ROOT/'dist'
M=json.loads((ROOT/'docs/migration-manifest.json').read_text())
OLD=set(subprocess.check_output(['git','ls-tree','-r','--name-only',M['source_commit']],cwd=ROOT,text=True).splitlines())
class Links(HTMLParser):
 def __init__(self):super().__init__();self.links=[]
 def handle_starttag(self,tag,attrs):
  for key,value in attrs:
   if key in ['href','src','poster'] and value:self.links.append(value)
 def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs)
checked=set();missing=[];new_missing=[]
for page in M['pages']+[{'file':'writing/building-persistent-memory-for-coding-agents.html','url':'/writing/building-persistent-memory-for-coding-agents'}]:
 p=Links();p.feed((DIST/page['file']).read_text())
 for link in p.links:
  url=urlsplit(urljoin('https://aryasomu.com'+page['url'],link))
  if url.scheme not in ['https','http'] or url.hostname not in ['aryasomu.com','www.aryasomu.com']:continue
  path=unquote(url.path).lstrip('/');candidates=[path,path+'.html',path.rstrip('/')+'/index.html' if path else 'index.html']
  checked.add(url.path)
  if not any((DIST/c).is_file() for c in candidates):
   item={'page':page['url'],'target':url.path,'preexisting':not any(c in OLD for c in candidates)};missing.append(item)
   new_missing.append(item)
(ROOT/'review/static-links.json').write_text(json.dumps({'unique_targets':len(checked),'missing':missing,'new_missing':new_missing},indent=2));print(f'{len(checked)} same-site targets; {len(new_missing)} new missing links; {len(missing)} pre-existing unresolved references.');assert not new_missing
