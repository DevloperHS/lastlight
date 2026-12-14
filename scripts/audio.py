import wave,math,random,array
random.seed(20)
rate=48000
data=array.array('h')
tau=math.tau
tick=0
for i in range(60*rate):
 t=i/rate
 if t>=tick:
  last=t
  tick=t+random.uniform(.04,.32 if t>40 else 3.1)
 u=t-last
 value=690*math.sin(t*tau*58)+174*math.sin(t*tau*117)
 if u<.009:value+=random.uniform(-2900,2900)*math.exp(-490*u)
 v=t%10
 if v<.7:value+=math.exp(-6*v)*random.uniform(-1300,1300)
 if 7<v<8:value+=math.sin(tau*(194-39*(v-7))*(v-7))*750*math.exp(-4*(v-7))
 data.append(int(value))
with wave.open('media/inside.wav','wb') as f:
 f.setparams((1,2,rate,0,'NONE','NONE'));f.writeframes(data.tobytes())
