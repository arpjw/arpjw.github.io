from collections import OrderedDict
class Cache:
    def __init__(self,capacity,now):
        if type(capacity) is not int or capacity<=0:raise ValueError("capacity")
        self.capacity=capacity;self.now=now;self.items=OrderedDict()
    def put(self,key,value,ttl):
        now=self.now()
        for k,(_,expiry) in list(self.items.items()):
            if now>=expiry:del self.items[k]
        self.items.pop(key,None)
        if ttl<=0:return
        self.items[key]=(value,now+ttl)
        if len(self.items)>self.capacity:self.items.popitem(last=False)
    def get(self,key):
        if key not in self.items:return None
        value,expiry=self.items[key]
        if self.now()>=expiry:
            del self.items[key];return None
        self.items.move_to_end(key)
        return value
