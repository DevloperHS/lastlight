import wave,math,random,array
random.seed(20)
rate=48000
data=array.array('h')
tau=math.tau
tick=0
events=[4.7,22.4,41.5]
air=0
for i in range(60*rate):
 t=i/rate
 if t>=tick:
  last=t
  tick=t+random.uniform(.04,.32 if t>40 else 3.1)
 u=t-last
 value=741*math.sin(t*tau*56+.78*math.sin(t*.49))+190*math.sin(t*tau*112.5)
 air=.92*air+random.uniform(-52,52)
 value+=air
 for event in events:
  u0=t-event
  if -.11<u0<-.04:
   value+=1240*math.sin(u0*tau*1350)*math.sin(math.pi*(u0+.11)/.07)
  if -.05<u0<3.5:
   value+=random.uniform(-120,120)
 if u<.009:value+=random.uniform(-2900,2900)*math.exp(-490*u)
 v=t%10
 if v<.7:value+=math.exp(-6*v)*random.uniform(-1300,1300)
 if 7<v<8:value+=math.sin(tau*(194-39*(v-7))*(v-7))*750*math.exp(-4*(v-7))
 data.append(int(value))
with wave.open('media/inside.wav','wb') as f:
 f.setparams((1,2,rate,0,'NONE','NONE'));f.writeframes(data.tobytes())
