exec(open('scripts/refs.py').read().split('with cf.ThreadPoolExecutor')[0])
jobs={}
for key,idx in zip(topics,[[0,4],[0,2],[0,2,3],[],[0,3],[3,7],[0],[0],[3],[0,3],[0,2],[3],[],[0],[1],[0],[0],[0,4,7],[2],[],[0],[5],[2]]):
 urls=open('refs/'+key+'.urls').read().splitlines()
 for i in idx:jobs['refs/'+key[:9]+str(i)+'.jpg']=urls[i]
with cf.ThreadPoolExecutor(8) as p:list(p.map(save,jobs.items()))
