"""Assemble agentexams.org without logins, deployment or external downloads."""
from pathlib import Path
import csv,itertools,json,re,hashlib,argparse,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parent
SRC=ROOT/'src'
PUB=ROOT/'public'
STATIC=ROOT/'static'
SITE='https://agentexams.org'
TYPES={'Allocation':'split-order community-rides course-licenses park-crew flooring-rolls shuttle-pool',
       'Planning':'telescope-windows robot-cell-sequence room-calendar visitor-itinerary bike-bench crate-loop',
       'Production':'cover-crop reflow-folios banquet-batches inspection-holds',
       'Reconciliation':'archive-audit shift-ledger exchange-receipt orchard-lots exhibit-index replay-counters'}
FEATURED=['split-order','telescope-windows','reflow-folios','replay-counters','room-calendar','cover-crop']

def require(flag,why):
    if not flag: raise ValueError(why)


def encode(obj):
    return json.dumps(obj,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')


def records(name):
    with (SRC/name).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))


def orders():
    vendors={r['vendor']:{k:int(v) for k,v in r.items() if k!='vendor'} for r in records('quotes.csv')}
    def calculate(name,n):
        q=vendors[name]
        require(0<=n<=q['pack_limit'],'Invalid pack count')
        goods=q['usd_per_pack']*n
        freight=q['freight_usd'] if n else 0
        rebate=q['rebate_usd'] if n>=q['rebate_threshold_packs'] else 0
        return dict(vendor=name,packs=n,units=q['labels_per_pack']*n,goods=goods,freight=freight,
                    rebate=rebate,cost=goods+freight-rebate,day=q['arrival_day'] if n else 0)
    choices=[[calculate(k,count) for count in range(v['pack_limit']+1)] for k,v in vendors.items()]
    valid=[sum(l['cost'] for l in plan) for plan in itertools.product(*choices)
           if all(l['units']<=168 and l['day']<=5 for l in plan) and sum(l['units'] for l in plan)>=280]
    expected=min(valid)
    examples=[]
    for code in ('PO-101','PO-102','PO-104'):
        lines=[calculate(row['vendor'],int(row['packs'])) for row in records('orders.csv') if row['order_id']==code]
        require(len(lines)==len(set(l['vendor'] for l in lines)) and all(l['units']<=168 for l in lines),'Invalid sample')
        examples.append(dict(id=code,lines=lines,cost=sum(l['cost'] for l in lines),quantity=sum(l['units'] for l in lines),
                             day=max(l['day'] for l in lines),optimum=expected))
    require(expected==2101,'Recheck the price example')
    return examples


def catalog():
    arts=json.loads((SRC/'art.json').read_bytes())
    rows={r['id']:r for r in json.loads((SRC/'inventory.json').read_bytes())}
    category={name:label for label,names in TYPES.items() for name in names.split()}
    require(len(rows)==22 and set(rows)==set(arts)==set(category),'Different exercise set')
    out=[]
    for i,key in enumerate(FEATURED+[k for k in rows if k not in FEATURED]):
        require(re.fullmatch('[a-z][a-z0-9-]+',key),key)
        for tag in ET.fromstring('<svg>'+arts[key]+'</svg>').iter():
            require(tag.tag in {'svg','g','circle','path','rect','line','polygon','ellipse','polyline'},'Invalid illustration')
            require(not any(k.startswith('on') or 'href' in k or 'url(' in v for k,v in tag.attrib.items()),'Active SVG')
        out.append({field:rows[key][field] for field in ('id','role','code','title')}|dict(category=category[key],art=arts[key],color=[0,1,2,3,2,0][i%6]))
    return out


def assemble():
    index=(SRC/'index.html').read_text()
    tokens={'js':(SRC/'main.js').read_text(),'css':(SRC/'main.css').read_text(),'orders':encode(orders()),'catalog':encode(catalog())}
    for k,value in tokens.items():
        token='@@'+k+'@@'
        require(index.count(token)==1,token)
        index=index.replace(token,value)
    files={'index.html':index.encode(),'case-template.md':(STATIC/'case-template.md').read_bytes(),
           'robots.txt':f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n'.encode(),
           '404.html':b'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Agent Exams / Page missing</title><body style="background:#060818;color:white;margin:12vh 6vw;font:18px system-ui"><h1>We could not find that page.</h1><a style="color:#7cf5ec" href="/">Return to Agent Exams</a></body></html>',
           '_headers':b'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Cache-Control: public, no-transform, max-age=0, must-revalidate\n  X-Frame-Options: SAMEORIGIN\n'}
    for f in ['mark.svg','DM-Sans.woff2','DM-SANS-OFL.txt','share.png']:
        if (STATIC/f).is_file():files['assets/'+f]=(STATIC/f).read_bytes()
    for k in ['quotes.csv','orders.csv']:files['assets/'+k]=(SRC/k).read_bytes()
    for app in ['practice','fieldbook','workbooks']:
        raw=(SRC/(app+'.html')).read_text()
        require(raw.count('<body>')==1,'Unrecognized subpage '+app)
        link='<a class="ae-home" href="index.html#examples" style="display:block;padding:10px 4.5%;font:600 14px system-ui;color:#f5fbff;background:#070919;text-decoration:none">← Agent Exams</a>'
        line='<link rel="canonical" href="'+SITE+'/'+app+'.html"><link rel="icon" href="assets/mark.svg" type="image/svg+xml">'
        raw=raw.replace('<body>','<body>'+link,1).replace('</head>',line+'</head>',1)
        files[app+'.html']=raw.encode()
    files['sitemap.xml']=('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
          ''.join('<url><loc>'+SITE+'/'+name+'</loc></url>\n' for name in ['','practice.html','fieldbook.html','workbooks.html'])+'</urlset>\n').encode()
    return files


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--verify',action='store_true')
    a=p.parse_args()
    files=assemble()
    if a.verify:require('assets/share.png' in files,'Render the social card')
    for name,raw in files.items():
        f=PUB/name
        if not a.verify:
            f.parent.mkdir(parents=True,exist_ok=True)
            f.write_bytes(raw)
        require(not f.is_symlink() and f.read_bytes()==raw,'Stale file '+name)
    require({f.relative_to(PUB).as_posix() for f in PUB.rglob('*') if f.is_file()}==set(files),'Unexpected public files')
    print(len(files),'files;',len(files['index.html']),'bytes in landing page;',hashlib.sha256(files['index.html']).hexdigest())

if __name__=='__main__':main()
