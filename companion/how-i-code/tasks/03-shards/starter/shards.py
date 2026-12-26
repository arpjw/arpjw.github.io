def missing_shards(total, size, manifest):
    pending=[]
    for i in range(total//size):
        if str(i) not in manifest:
            pending.append((i,i*size,(i+1)*size))
    return pending
