exec(open('scripts/photos.py').read().split('with cf.ThreadPoolExecutor(8)')[0])
def fetch(k):
 try:
  data=get('https://en.wikipedia.org/wiki/'+k).decode()
  imgs=re.findall(r'<img[^>]*?src="(?:https:)?(//(?:upload|thumb).wikimedia.org/[^"]+)"',data)
  for u in imgs:
   for name,url in jobs.items():
    if '/'+url.split('/')[-1]+'/' in u:save((name,'https:'+html.unescape(u)))
 except Exception as e:print(e)
def nasa(q):
 try:
  items=requests.get('https://images-api.nasa.gov/search',params={'q':q,'media_type':'image'}).json()['collection']['items']
  for i in items[:1]:
   print(q,i['data'][0]['title'])
   save(('refs/'+q+'.jpg',i['links'][0]['href'].replace('http:','https:')))
 except Exception as e:print(e)
with cf.ThreadPoolExecutor(3) as p:
 list(p.map(nasa,['ISS solar transit','ISS radiator','solar farm','lunar mass driver','Apollo rover dust','solar array deployment','Webb sunshield','Starlink satellites','earth terminator','LRO crater','Venus transit','Mercury transit','total eclipse']))
 list(p.map(fetch,topics+['Photovoltaic_power_station']))
