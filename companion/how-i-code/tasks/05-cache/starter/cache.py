class Cache:
    def __init__(self,capacity,now):
        self.capacity=capacity
        self.now=now
        self.items={}
    def put(self,key,value,ttl):
        if len(self.items)>=self.capacity:
            self.items.pop(next(iter(self.items)))
        self.items[key]=(value,self.now()+ttl)
    def get(self,key):
        item=self.items.get(key)
        if not item:return None
        value,expires=item
        if self.now()>expires:return None
        return value
