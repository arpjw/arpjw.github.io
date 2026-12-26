def summarize(rows):
    errors = []
    biases = []
    weight = 0
    for p, y, w in rows:
        errors.append((p-y)**2)
        biases.append(p-y)
        weight += w
    return {"count":len(errors), "weight":weight,
            "brier":sum(errors)/len(errors), "bias":sum(biases)/len(biases)}
