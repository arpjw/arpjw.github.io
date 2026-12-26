export function aggregate(pages) {
  const groups=new Map(),seen=new Set();
  for(const page of pages) for(const r of page){
    if(typeof r.id!=="string" || !r.id || seen.has(r.id)) continue;
    seen.add(r.id);
    if(typeof r.model!=="string" || !r.model || r.status!=="completed" || ![r.input,r.output,r.cost].every(n=>typeof n==="number" && Number.isFinite(n) && n>=0)) continue;
    if(!groups.has(r.model)) groups.set(r.model,{model:r.model,requests:0,input:0,output:0,cost:0});
    const g=groups.get(r.model);g.requests++;g.input+=r.input;g.output+=r.output;g.cost+=r.cost;
  }
  return [...groups.values()].sort((a,b)=>a.model<b.model?-1:a.model>b.model?1:0).map(g=>({...g,cost:Number(g.cost.toFixed(8))}));
}
