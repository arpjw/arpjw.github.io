"""Validate the public derivative and regenerate figure data without inference."""
from __future__ import annotations
import csv, hashlib, json, math, statistics
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HASH = '32791c528d128d6e84818f2952f60ce652e9f15cf293b5ca6766dcb7c4bf8031'
NAMES = {'opencode-deepseek':'DeepSeek', 'opencode-inkling':'Inkling', 'opencode-default':'OpenCode default', 'opencode-savant':'Savant', 'codex-gpt-6-astra-medium':'Codex', 'opencode-explicit-delegation':'Explicit delegation'}

def main() -> None:
    rows = list(csv.DictReader((ROOT/'results.csv').open()))
    assert len(rows)==36 and len({(r['workflow'],r['task']) for r in rows})==36
    assert set(r['workflow'] for r in rows)==set(NAMES)
    tasks = sorted(p.name for p in (ROOT/'tasks').iterdir() if p.is_dir())
    assert len(tasks)==6
    digest=hashlib.sha256()
    for p in sorted((ROOT/'tasks').rglob('*')):
        if p.is_file() and '__pycache__' not in p.parts:
            digest.update(str(p.relative_to(ROOT/'tasks')).encode()+b'\0'+p.read_bytes())
    assert digest.hexdigest()==HASH
    for name, expected in json.loads((ROOT/'source-hashes.json').read_text()).items():
        assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==expected, name
    groups=[]
    for key,name in NAMES.items():
        group=[r for r in rows if r['workflow']==key]
        assert sorted(r['task'] for r in group)==tasks
        assert all(r['rep']=='1' and r['passed']=='True' and r['status']=='complete' and r['suite_hash']==HASH for r in group)
        cloud=key.startswith('opencode-')
        assert all(bool(r['estimated_cost_usd'])==cloud for r in group)
        assert all(r['child_sessions']==('2' if key.endswith('explicit-delegation') else '0' if cloud else '') for r in group)
        seconds=[float(r['wall_seconds']) for r in group]
        assert all(math.isfinite(s) and s>0 for s in seconds)
        total=sum(Decimal(r['estimated_cost_usd']) for r in group) if cloud else None
        observations=[dict(task=r['task'], seconds=float(r['wall_seconds']), cost=float(r['estimated_cost_usd']) if cloud else None, children=int(r['child_sessions']) if cloud else None) for r in group]
        groups.append(dict(key=key,name=name,model=group[0]['model_id'],passed=6,n=6,mean=statistics.mean(seconds),median=statistics.median(seconds),minimum=min(seconds),maximum=max(seconds),total=float(total) if total is not None else None,cost=float(total/6) if total is not None else None,observations=observations))
    total=sum(Decimal(r['estimated_cost_usd']) for r in rows if r['estimated_cost_usd'])
    assert total==Decimal('0.23324175')
    groups.sort(key=lambda g:g['mean'])
    data=dict(suite_hash=HASH,scope='36 primary cloud/subscription workflow trials; six fixed tasks; one observation per pair',experiment_date='2026-12-25 America/Los_Angeles',snapshot_date='2026-12-26',total_estimated_usd=float(total),tasks=tasks,groups=groups)
    (ROOT/'figure-data.json').write_text(json.dumps(data,indent=2)+'\n')
    for g in groups:
        print(f"{g['name']:22} 6/6  mean {g['mean']:.2f}s  median {g['median']:.2f}s  estimate/task {g['cost'] if g['cost'] is not None else 'unavailable'}")
    print('Validated 36 rows, original fixtures and sources; total estimate $'+str(total))

if __name__=='__main__':
    main()
