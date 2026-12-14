import requests,re,html,concurrent.futures as cf,pathlib,urllib.parse as up,os
from PIL import Image
from io import BytesIO
def get(url):
 r=requests.get(url,timeout=50,headers={'User-Agent':'SunMindReferenceStudy/1.0 (local educational photo study)'})
 r.raise_for_status()
 return r.content
def save(pair):
 name,url=pair
 if os.path.exists(name):return
 try:
  b=get(url)
  im=Image.open(BytesIO(b))
  if name.startswith('refs'): im.thumbnail((1440,1100))
  im.convert('RGB').save(name,quality=94)
  with open('refs/CREDITS.md','a',encoding='utf8') as f:f.write(f'- [{name}]({url})\n')
  print(name,im.size,flush=True)
 except Exception as e:print(str(e)[:130],flush=True)
def wiki(topic):
 try:
  data=get('https://en.wikipedia.org/wiki/'+topic).decode()
  urls=list(dict.fromkeys('https:'+html.unescape(u).replace('thumb.wikimedia','upload.wikimedia').replace('/thumb/','/') for u in re.findall(r'<img[^>]*?src="(?:https:)?(//(?:upload|thumb).wikimedia.org/[^"]+?\.(?:jpg|jpeg))',data,re.I) if '.svg' not in u))
  open('refs/'+topic+'.urls','w').write('\n'.join(urls))
 except Exception as e: print(e,flush=True)
topics='Starlink Starship_(spacecraft) Electrical_system_of_the_International_Space_Station External_Active_Thermal_Control_System Lunar_Roving_Vehicle Apollo_17 Mass_driver Electromagnetic_Aircraft_Launch_System Maglev Large_Hadron_Collider Hyperloop Open-pit_mining Solar_Star Curiosity_(rover) Transit_of_Venus Transit_of_Mercury Solar_eclipse Satellite_flare James_Webb_Space_Telescope Solar_and_Heliospheric_Observatory International_Space_Station Lunar_Reconnaissance_Orbiter Terminator_(solar)'.split()
assets={'public/'+n+'.jpg':'https://www.solarsystemscope.com/textures/download/2k_'+m+'.jpg' for n,m in [('day','earth_daymap'),('night','earth_nightmap'),('clouds','earth_clouds'),('moon','moon')]}
assets.update({'refs/SDO.jpg':'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_HMIIC.jpg','refs/SOHO.jpg':'https://soho.nascom.nasa.gov/data/realtime/c2/1024/latest.jpg','refs/limb.jpg':'https://images-assets.nasa.gov/image/iss040e090540/iss040e090540~large.jpg'})
with cf.ThreadPoolExecutor(10) as p:
 list(p.map(wiki,topics))
 list(p.map(save,assets.items()))

