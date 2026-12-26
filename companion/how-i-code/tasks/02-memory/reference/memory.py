def retrieve(events, scope, query, k):
    if k <= 0: return []
    latest={}
    for event in events:
        if event["scope"]==scope:latest[event["id"]]=event
    q=query.strip().casefold()
    return sorted((e for e in latest.values() if not e["deleted"] and q in e["text"].casefold()),
                  key=lambda e:(-e["ts"],e["id"]))[:k]
