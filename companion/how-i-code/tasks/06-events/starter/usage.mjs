export function aggregate(pages) {
  const groups = {};
  for (const page of pages) for (const r of page) {
    const g = groups[r.model] ??= {model:r.model,requests:0,input:0,output:0,cost:0};
    g.requests++; g.input+=r.input; g.output+=r.output; g.cost+=r.cost;
  }
  return Object.values(groups);
}
