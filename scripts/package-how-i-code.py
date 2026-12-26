"""Build the allowlisted reproducibility archive. No raw run directories are read."""
from pathlib import Path
import hashlib, json, re, shutil, zipfile
ROOT=Path(__file__).resolve().parents[1]
pkg=ROOT/'companion/how-i-code'
unused={'Playback.astro','playback.ts','sequence.ts'}
for name in unused:
    (pkg/'figures'/name).unlink(missing_ok=True)
for src in (ROOT/'src/components/how-i-code').glob('*'):
    if src.name in unused: continue
    if src.suffix in ('.astro','.css','.ts'):
        target=pkg/('article' if src.name=='Article.astro' else 'figures')/src.name
        target.parent.mkdir(exist_ok=True);shutil.copyfile(src,target)
shutil.copyfile(ROOT/'src/pages/writing/how-i-code.astro',pkg/'article/how-i-code.astro')
for src in (ROOT/'src/components/how-i-code/editorial').glob('*.svg'):
    target=pkg/'figures/editorial'/src.name
    target.parent.mkdir(exist_ok=True);shutil.copyfile(src,target)
for name in ['generate-how-i-code-illustrations.py','verify-how-i-code-illustrations.py']:
    shutil.copyfile(ROOT/'scripts'/name,pkg/name)
illustration_files=sorted([* (pkg/'figures').rglob('*'),pkg/'generate-how-i-code-illustrations.py',pkg/'verify-how-i-code-illustrations.py'])
(pkg/'illustration-hashes.json').write_text(json.dumps({str(p.relative_to(pkg)):hashlib.sha256(p.read_bytes()).hexdigest() for p in illustration_files if p.is_file()},indent=2)+'\n')
files=sorted(p for p in pkg.rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix!='.pyc')
for p in files:
    if p.suffix == '.png':
        assert p.name in {'architecture.png','latency.png','cost.png','delegation.png'}
        assert p.read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
        continue
    text=p.read_text()
    # Public canonical/feed metadata is expected in the publication wrapper.
    text=text.replace("https://aryasomu.com", "https://public-site.example")
    assert not re.search(r'/Users/|/home/[a-zA-Z]|aryasomu|\bses_[a-zA-Z0-9]+|sk-[a-zA-Z0-9]{15,}|vck_[a-zA-Z0-9]+',text), f'Private marker in {p.name}'
    assert p.name not in ('agent.jsonl','session-tree.json','auth.json','pilot-ledger.json')
with zipfile.ZipFile(ROOT/'companion/how-i-code.zip','w',zipfile.ZIP_DEFLATED) as z:
    for p in files:
        info=zipfile.ZipInfo('how-i-code/'+str(p.relative_to(pkg)),date_time=(2026,12,26,0,0,0))
        info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o644<<16
        z.writestr(info,p.read_bytes())
print(f'Packaged {len(files)} allowlisted files; privacy marker scan passed.')
