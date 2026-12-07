"""Build the coverage list and an all-history deployment snapshot before daily collection."""
import datetime, json, re, time
from pathlib import Path
from alphanet_api import Client

def discover():
    client=Client(json.loads(Path('pipeline/strategies.json').read_text()))
    since='2026-10-01 00:00:00'
    rows={}; cursors=set()
    while since not in cursors:
        cursors.add(since)
        d=client.get(client.dep_path,{'since':since,'limit':1000})['data']
        for r in d['items']:
            w=r['wallet'].lower()
            if not re.fullmatch('0x[0-9a-f]{40}',w) or not r['id']:raise ValueError('Invalid deployment')
            rows[r['id']]=dict(id=r['id'],wallet=w,strategy=r['strategy'],asset=r['asset'],amount=r['amountUsdc'],start=r['startAt'],stop=r.get('stopAt'),reason=r.get('stopReason'),status=r['status'])
        if d['hasMore'] is False:break
        since=d['nextSince']
    else:raise ValueError('Repeated cursor')
    if not rows:raise ValueError('Empty deployment catalog')
    p=Path('pipeline/watchlist.json');wl=json.loads(p.read_text());known={v['addr'].lower() for v in wl['addresses']}
    for w in sorted({r['wallet'] for r in rows.values()}-known):
        wl['addresses'].append(dict(addr=w,added=datetime.date.today().isoformat(),label=f"#{len(wl['addresses'])+1} {w[:6]}…{w[-4:]}"))
    p.write_text(json.dumps(wl,ensure_ascii=False,indent=2)+'\n')
    Path('data/activity-baseline.json').write_text(json.dumps(dict(scope='all',at=int(time.time()*1000),rows=list(rows.values())),separators=(',',':')))
if __name__=='__main__':discover()
