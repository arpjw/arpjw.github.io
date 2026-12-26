"""Check the local release's metadata, discovery links and companion contents."""
from pathlib import Path
from html.parser import HTMLParser
from datetime import datetime
from email.utils import parsedate_to_datetime
import json, zipfile, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
URL='https://aryasomu.com/writing/how-i-code'
class Tags(HTMLParser):
    def __init__(self):
        super().__init__();self.tags=[]
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs)))
def tags(path):
    p=Tags();p.feed(path.read_text());return p.tags
for name in ['dist','.preview-dist']:
    build=ROOT/name
    page=build/'writing/how-i-code.html'
    source=page.read_text();nodes=tags(page)
    assert 'TB06' in source and 'Unpublished' not in source and 'Draft' not in source and 'noindex' not in source
    assert sum(t=='link' and a.get('rel')=='canonical' and a.get('href')==URL for t,a in nodes)==1
    published=next(a['content'] for t,a in nodes if t=='meta' and a.get('property')=='article:published_time')
    assert next(a['content'] for t,a in nodes if t=='meta' and a.get('property')=='og:url')==URL
    assert sum(t=='figure' and 'hc-editorial' in a.get('class','') for t,a in nodes)==4
    for index in ['index.html','writing/index.html']:
        assert sum(t=='a' and a.get('href','').endswith('writing/how-i-code' if index=='index.html' else 'how-i-code') for t,a in tags(build/index))==1
    feed=ET.parse(build/'writing/feed.xml').getroot().find('channel')
    items=[i for i in feed.findall('item') if i.findtext('link')==URL]
    assert len(items)==1 and items[0].findtext('guid')==URL
    assert parsedate_to_datetime(items[0].findtext('pubDate'))==datetime.fromisoformat(published)
    assert parsedate_to_datetime(feed.findtext('lastBuildDate'))>=datetime.fromisoformat(published)
    ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
    entries=[e for e in ET.parse(build/'sitemap.xml').getroot().findall('s:url',ns) if e.findtext('s:loc',namespaces=ns)==URL]
    assert len(entries)==1 and entries[0].findtext('s:lastmod',namespaces=ns)==published[:10]
    for filename in ['results.csv','figure-data.json','companion.zip']:
        expected=ROOT/'companion'/('how-i-code.zip' if filename.endswith('.zip') else 'how-i-code/'+filename)
        assert (build/'writing/how-i-code-data'/filename).read_bytes()==expected.read_bytes()
with zipfile.ZipFile(ROOT/'companion/how-i-code.zip') as z:
    assert 'how-i-code/article/article.md' in z.namelist()
    assert not any('draft' in n.lower() for n in z.namelist())
    for n in z.namelist():
        if n.endswith(('.md','.astro','.json')):
            text=z.read(n).decode()
            assert 'Unpublished' not in text and 'provisional' not in text,n
print('Release and preview: canonical metadata, dates, TB06 discovery, RSS, sitemap and companion contents passed.')
