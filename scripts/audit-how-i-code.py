"""Read-only extraction of the scoped primary matrix; never invokes an agent."""
from pathlib import Path
import argparse, csv, hashlib, json, shutil
from decimal import Decimal

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / 'companion/how-i-code'
EXPECTED = '32791c528d128d6e84818f2952f60ce652e9f15cf293b5ca6766dcb7c4bf8031'
LABELS = {'opencode-'+n for n in ('deepseek', 'inkling', 'default', 'savant', 'explicit-delegation')} | {'codex-gpt-6-astra-medium'}

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    source = args.source.resolve()
    paths = sorted(p for p in source.rglob('*') if p.is_file() and '__pycache__' not in p.parts)
    before = {str(p.relative_to(source)): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
    h = hashlib.sha256()
    for p in sorted((source/'tasks').rglob('*')):
        if p.is_file() and '__pycache__' not in p.parts:
            h.update(str(p.relative_to(source/'tasks')).encode()+b'\0'+p.read_bytes())
    assert h.hexdigest() == EXPECTED
    rows, evidence = [], []
    index = {r['run_id']: r for r in csv.DictReader((source/'runs/results.csv').open())}
    for p in sorted((source/'runs').glob('*/result.json')):
        r = json.loads(p.read_text())
        if r['label'] not in LABELS or r['track'] != 'workflow':
            continue
        assert r['status'] == 'complete' and r['grade']['passed']
        assert all(r['grade']['checks'][k]['passed'] for k in ('public','hidden'))
        assert r['suite_hash'] == EXPECTED and r['rep'] == 1
        assert index[p.parent.name]['passed'].lower() == 'true'
        assert abs(float(index[p.parent.name]['wall_seconds'])-r['wall_seconds']) < 1e-9
        cost, children = None, None
        if r['label'].startswith('opencode-'):
            t = json.loads((p.parent/'session-tree.json').read_text())
            assert t['complete'] and r['cost_usd'] is None
            ids = {s['id'] for s in t['sessions']}
            descendants = [s for s in t['sessions'] if s['parent_id'] in ids]
            children = len(descendants)
            cost = Decimal(str(t['cost_usd_estimate'])).quantize(Decimal('0.000000000001'))
            assert abs(cost-sum(Decimal(str(s['cost_usd_estimate'])) for s in t['sessions'])) < Decimal('1e-12')
            assert children == (2 if r['label'].endswith('explicit-delegation') else 0)
            if children: assert t['all_requested_children_succeeded'] and all(s['idle_outcome']=='succeeded' for s in descendants)
        row = dict(workflow=r['label'], model_id=r['model'], task=r['task'], rep=r['rep'], status=r['status'], passed=True,
                   wall_seconds=r['wall_seconds'], estimated_cost_usd=str(cost) if cost is not None else '', child_sessions=children if children is not None else '',
                   cost_basis='OpenCode complete session-tree estimate; not invoice' if cost is not None else 'Unavailable subscription marginal cost', suite_hash=EXPECTED, scope='primary-cloud-workflow-2026-12-25')
        rows.append(row)
        evidence.append(dict(workflow=r['label'], task=r['task'], source=str(p.relative_to(source)), sha256=before[str(p.relative_to(source))], tree_sha256=before.get(str((p.parent/'session-tree.json').relative_to(source)))))
    assert len(rows)==36 and len({(r['workflow'],r['task']) for r in rows})==36
    assert sum(Decimal(r['estimated_cost_usd']) for r in rows if r['estimated_cost_usd']) == Decimal('0.23324175')
    rows.sort(key=lambda r:(r['workflow'],r['task']))
    PACKAGE.mkdir(parents=True,exist_ok=True)
    with (PACKAGE/'results.csv').open('w') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    for folder in ('tasks','tests'):
        shutil.copytree(source/folder,PACKAGE/folder,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
    for name in ('bench.py','opencode_bench.py'):
        shutil.copyfile(source/name,PACKAGE/name)
    versions={name:before[name] for name in before if name in ('bench.py','opencode_bench.py') or name.startswith(('tasks/','tests/'))}
    (PACKAGE/'source-hashes.json').write_text(json.dumps(versions,indent=2)+'\n')
    # Keep source record identifiers only in the ignored private audit, not the companion.
    out=ROOT/'review/how-i-code';out.mkdir(parents=True,exist_ok=True)
    (out/'evidence-map-private.json').write_text(json.dumps(evidence,indent=2)+'\n')
    assert all(hashlib.sha256((source/name).read_bytes()).hexdigest()==value for name,value in before.items())
    (out/'original-hashes.json').write_text(json.dumps(before,indent=2)+'\n')
    print(f'Validated {len(rows)} unique primary pairs; 30 complete cost trees; $0.23324175; suite hash matches. Originals unchanged.')

if __name__ == '__main__':
    main()
