# mk60.py N out : live.json with N people, all of them reported just now
import json,sys,datetime
n,out=int(sys.argv[1]),sys.argv[2]; d=json.load(open('$WORK/live.json')); ag=d['agents']; first=next(iter(ag)); now=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'); jobs=['frontend','backend','design','test','data','docs','ops']
if n<len(ag): d['agents']={k:ag[k] for k in list(ag)[:n]}
for i in range(n-len(ag)): ag[f'w-{i}']={'id':f'w-{i}','name':f'Worker {i+1}','job':jobs[i%7],'task':f'Part {i+1} of the search','state':'working','status':'working','reportsTo':first,'progress':(i*7)%90}
for a in d['agents'].values(): a['updatedAt']=now
json.dump(d,open(out,'w')); print(len(d['agents']), now)
