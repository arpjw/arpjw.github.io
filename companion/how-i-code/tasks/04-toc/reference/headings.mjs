export function headingIds(headings) {
  const used = new Set();
  return headings.map(h => {
    const base = h.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"") || "section";
    let id=base, i=2;
    while(used.has(id)) id=base+"-"+(i++);
    used.add(id);
    return id;
  });
}
