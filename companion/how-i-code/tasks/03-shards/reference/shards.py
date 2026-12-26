def missing_shards(total,size,manifest):
    if type(total) is not int or type(size) is not int or total<0 or size<=0:raise ValueError("invalid dimensions")
    pending=[]
    for i,start in enumerate(range(0,total,size)):
        end=min(start+size,total)
        r=manifest.get(str(i))
        if not (isinstance(r,dict) and type(r.get("start")) is int and type(r.get("end")) is int and r["start"]==start and r["end"]==end and isinstance(r.get("checksum"),str) and r["checksum"].strip()):
            pending.append((i,start,end))
    return pending
