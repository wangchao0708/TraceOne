"""Build the Codex evidence check from the published 48-pair development data only."""
from collections import Counter,defaultdict
import math,json,statistics
from pathlib import Path

def fit_guard(points):
    size=len(points)
    brands=[Counter(q['brand'][i] for q in points) for i in range(48)]
    counts=Counter(n for q in points for n in q['number'] if n)
    def loo(q):
        b=sum(math.log((size-1+.25)/(c[k]-1+.25)) for k,c in zip(q['brand'],brands))/48
        hist=Counter(n for n in q['number'] if n)
        x=sum(m*math.log((size-1+.25)/(counts[n]-m+.25)) for n,m in hist.items())/sum(hist.values())
        return b,x
    stats=[(statistics.mean(v),statistics.pstdev(v)) for v in zip(*(loo(q) for q in points))]
    return dict(size=size,brand=brands,number=counts,stats=stats)

def build(repo):
    rank=json.loads((repo/'dist/data/pairs48-v1.json').read_bytes())['expanded']['rank']
    groups=defaultdict(list)
    for label,pt in zip(rank['labels'],rank['refs']):
        groups[label].append(pt)
    for row in map(json.loads,(repo/'data/public/development-astra63-v1.jsonl').read_bytes().splitlines()):
        if row['route']=='gpt-6.3-astra':
            groups[row['route']].append(row)
    assert len(groups)==11 and sum(map(len,groups.values()))==847
    return {model:fit_guard(rows) for model,rows in groups.items()}

if __name__=='__main__':
    repo=Path(__file__).resolve().parents[1]
    path=repo/'dist/data/codex-support-v1.json'
    path.write_text(json.dumps(build(repo),ensure_ascii=False,separators=(',',':'))+'\n')
