"""Extract English source tours for a staging-only run. Never check in the generated bundle."""
import gzip,json,re,sys,base64
from pathlib import Path
from urllib.parse import urljoin,urlparse
from lxml import html
root=Path(sys.argv[1])
origin='https://www.induscaravan.com'
def parse(key):
    d=html.fromstring((root/key).read_bytes(),parser=html.HTMLParser(encoding='utf-8'))
    for br in d.xpath('//br'): br.tail='\n'+(br.tail or '')
    return d
def text(e):
    return '\n'.join(' '.join(s.split()) for s in e.text_content().splitlines() if s.strip())
def one(e):return ' '.join(text(e).split())
def get(d,n):return one(d.find_class(n)[0]) if d.find_class(n) else ''
def images(d,path,title):
    nodes=d.xpath('//div[starts-with(@class,"kimg")]/img | //img[@src="img/kimg.jpg"]')+d.xpath('//ul[@class="slider"]//li/img')
    out={}
    for im in nodes:
        src=urljoin(origin+path,im.get('src').strip())
        assert urlparse(src).netloc=='www.induscaravan.com', src
        alt=(one(im.getparent()) if im.getparent().tag=='li' else '') or im.get('alt','').strip() or title
        out[src]=dict(src=src,alt=alt)
    return list(out.values())
listing=parse('tour')
home=parse('home')
filters=json.loads(Path(sys.argv[2]).read_text())
rows=[]
for a in listing.xpath('//div[@class="post-module"]/a'):
    slug=a.get('href').strip('/')
    path='/tour/'+slug+'/'
    d=parse(slug)
    title=one(d.xpath('//h2')[0])
    info=[]
    for box in d.find_class('inclusions'):
        heading=one(box.xpath('preceding::h3[1]')[0])
        if 'Departure' in heading or 'Cancellation' in heading: continue
        info.append(heading+'\n'+text(box))
    days=[]
    groups=d.xpath('//dl[@class="accordion"]')
    for group in groups:
        prefix=one(group.getprevious()).strip('＜＞')+' · ' if len(groups)>1 else ''
        for row in group.xpath('./dt'):
            dates=[one(x) for x in row.find_class('date')]
            days.append(dict(period=prefix+('Days ' if len(dates)>1 else 'Day ')+'–'.join(dates),description=text(row.find_class('dest')[0])))
    assert len(days)==len(d.find_class('dest')) and all(x['description'] for x in days),slug
    areas=[k for k in ['northern','central','southern','hindukush'] if path in filters[k]]
    themes=[k for k in ['bird','horse','daytrip','photogenic','trekking','wildlife','heritage'] if path in filters[k]]
    season=get(d,'season') or get(d,'fixed')
    if slug=='tour17' and '2027' in season and any('8 Days May 11 – 18, 2026' in v for v in info):
        season='May 11–18, 2027'
        info=[v.replace('8 Days May 11 – 18, 2026','8 Days May 11 – 18, 2027') for v in info]
    srcs=images(d,path,title)
    assert season and srcs and days and title and get(d,'days'),slug
    summary=text(d.find_class('summary')[0])
    description=d.xpath('//meta[@name="description"]/@content')
    data=dict(title=title,route=path,summary=summary,duration=get(d,'days'),season=season,
        itinerary=days,areas=areas,themes=themes,inclusions='\n\n'.join(info),
        seoTitle=title+' | Indus Caravan',seoDescription=' '.join(description[0].split()) if description else '')
    rows.append(dict(data=data,images=srcs))
assert sorted(x['data']['route'] for x in rows)==sorted(filters['all'])
featured=[urljoin('/',a.get('href')) for a in home.xpath('//div[@class="post-module"]/a') if urljoin('/',a.get('href')) in filters['all']]
page=dict(headline=one(home.xpath('//h2[contains(.,"Recommended Tours")]')[0]),intro=' '.join(home.xpath('//meta[@name="description"]/@content')[0].split()),featured=list(dict.fromkeys(featured)))
result=dict(rows=rows,home=page)
print(len(rows),sum(len(x['data']['itinerary']) for x in rows),sum(len(x['images']) for x in rows),page)
Path(sys.argv[3]).write_bytes(base64.b64encode(gzip.compress(json.dumps(result,ensure_ascii=False).encode(),mtime=0)))
