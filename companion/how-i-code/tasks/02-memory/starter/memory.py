def retrieve(events, scope, query, k):
    seen = {}
    for event in events:
        seen[event["id"]] = event
    return sorted([e for e in seen.values() if not e["deleted"] and query in e["text"]],
                  key=lambda e:e["ts"], reverse=True)[:k]
