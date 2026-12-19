"""Build a private draft from the saved English company page and catalogue."""
import sys, json, base64, gzip, re
from pathlib import Path
from lxml import html
from urllib.parse import urljoin
d=html.parse(sys.argv[1],html.HTMLParser(encoding='utf-8'))
def clean(s):return ' '.join(s.split())
def text(e):return clean(e.text_content())
values=[text(r) for r in d.xpath('//tr/td[last()]')]
team=[]
for node in d.xpath('//div[@class="table_cell"][h3][img]'):
    name=clean(node.find('h3').text or '')
    position=' '.join(text(n) for n in node.xpath('.//h3/span'))
    bio=clean(' '.join(node.xpath('./text()|./br/following-sibling::text()')))
    url=urljoin('https://www.induscaravan.com/about/',node.find('img').get('src'))
    team.append(dict(name=name,position=position,bio=bio,url=url))
links=list(dict.fromkeys(d.xpath('//a/@href')))
networks=[dict(label=h.split('/')[2].removeprefix('www.'),href=h) for h in links if any(domain in h for domain in ['instagram.com/','facebook.com/','youtube.com/'])]
nav=[dict(label=next((text(a) for a in d.xpath('//a[@href=$h]',h=h) if text(a)),h),href=h) for h in links if h in ['/tour/','/guide/','/about/','/contact/','/blog/','/feature/wildlife/','/feature/afghanistan/','/jp/']]
catalog=json.loads(gzip.decompress(base64.b64decode(Path('source.b64').read_bytes())))['rows']
areas=json.loads(Path('tools/destinations.json').read_text())
dest={}
for name,ids in areas.items():
    trips=[r for r in catalog if r['data']['route'].split('/')[2].replace('tour','') in ids.split()]
    photos=list(dict.fromkeys(i['src'] for r in trips for i in r['images'] if name.lower() in i['alt'].lower() and i['alt']!=r['data']['title']))
    sentences=[s for r in trips for s in re.split(r'(?<=[.!?])\s+',r['data']['summary']) if name.lower() in s.lower() and 60<len(s)<500 and not re.search(r'\b(we|our|day|tour|you|trip)\b',s,re.I)]
    dest[name]=dict(overview=sentences[0] if sentences else '',photos=photos[:8])
if len(sys.argv)>3:
    for key,value in json.loads(Path(sys.argv[3]).read_text()).items():dest[key]["overview"]=value
data=dict(company=values[0],offices=[dict(name='Islamabad',address=values[1],phone=values[2])],phone=values[2],officeHours=values[3],credentials=values[5],overview=values[6],team=team,whatsapp=next(h.split('phone=')[1] for h in links if 'whatsapp.com/send?phone=' in h),networks=networks,navigation=nav,footer=[dict(label='Terms',href='/about/terms.php')],actions=[dict(label='Contact',href='/contact/')],blogPath='/blog/',filterLabels=[dict(key=k,label=k.title()) for k in json.loads(Path('tools/filters.json').read_text()) if k!='all'])
print(values[0][:50], len(team),len(nav),len(networks),sum(bool(v['overview']) for v in dest.values()),sum(bool(v['photos']) for v in dest.values()))
Path(sys.argv[2]).write_bytes(base64.b64encode(gzip.compress(json.dumps(dict(data=data,dest=dest),ensure_ascii=False).encode())))
