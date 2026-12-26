export function headingIds(headings) {
  const counts = new Map();
  return headings.map(h => {
    const slug = h.toLowerCase().replaceAll(" ", "-");
    const n = (counts.get(slug) || 0) + 1;
    counts.set(slug, n);
    return n === 1 ? slug : slug + "-" + n;
  });
}
