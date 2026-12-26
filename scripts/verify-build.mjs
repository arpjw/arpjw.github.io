import {readFile, access, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve, relative, join} from 'node:path';
import assert from 'node:assert/strict';
const drafts=process.argv.includes('--drafts');
const root=resolve(drafts?'.preview-dist':'dist');
const manifest=JSON.parse(await readFile('docs/migration-manifest.json','utf8'));
for (const page of manifest.pages) await access(resolve(root,page.file));
for (const asset of manifest.assets) {
  const bytes=await readFile(resolve(root,asset.file));
  const current=await readFile(resolve('public',asset.file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),createHash('sha256').update(current).digest('hex'),`Asset not copied faithfully: ${asset.file}`);
}
async function* files(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const path=join(dir,entry.name);
    if(entry.isDirectory())yield* files(path);else yield relative(root,path);
  }
}
const paths=[];for await(const path of files(root))paths.push(path);
const slug='building-persistent-memory-for-coding-agents';
const article=await readFile(resolve(root,`writing/${slug}.html`),'utf8');
assert(!article.includes('noindex') && !article.includes('Unpublished draft'),'Published Brain still marked as draft');
assert(article.includes('TB05') && article.includes(`https://aryasomu.com/writing/${slug}`));
assert.equal(await readFile(resolve(root,`writing/${slug}-assets/figure-data.json`),'utf8'),await readFile('src/data/measurements.json','utf8'));
for(const file of ['index.html','writing/index.html','writing/feed.xml','sitemap.xml']) {
  const content=await readFile(resolve(root,file),'utf8');
  assert(content.includes(slug),`Missing Brain publication entry: ${file}`);
  assert(!content.includes(`_${slug}`),`Draft alias listed in ${file}`);
}
assert((await readFile(resolve(root,`writing/_${slug}.html`),'utf8')).includes('http-equiv="refresh"'));
const notes = await readFile(resolve(root,'notes/cs224r.html'),'utf8');
assert(!notes.includes('noindex') && !notes.includes('Draft notes'), 'Published notes still marked as draft');
assert(!notes.includes('About these notes') && !notes.includes('href="#sources"'), 'Removed notes footer remains');
assert(notes.includes('https://aryasomu.com/notes/cs224r'), 'Missing notes canonical URL');
assert.equal((notes.match(/data-lecture=/g) ?? []).length, 19, 'Missing lecture entries');
assert.equal((notes.match(/data-visual=/g) ?? []).length, 9, 'Missing teaching visuals');
for (const file of ['index.html','writing/index.html','writing/feed.xml','sitemap.xml']) {
  assert((await readFile(resolve(root,file),'utf8')).includes('/notes/cs224r'), `Missing notes publication entry: ${file}`);
}
const coding = await readFile(resolve(root,'writing/how-i-code.html'),'utf8');
assert(!coding.includes('noindex') && !/\b(?:Draft|Unpublished)\b/.test(coding), 'How I Code has release-blocking labels');
assert(coding.includes('TB06') && coding.includes('https://aryasomu.com/writing/how-i-code'));
assert(coding.includes('article:published_time') && coding.includes('og:type'));
for (const file of ['index.html','writing/index.html','writing/feed.xml','sitemap.xml']) {
  assert((await readFile(resolve(root,file),'utf8')).includes('how-i-code'), `Missing How I Code publication entry: ${file}`);
}
for (const name of ['results.csv','figure-data.json','companion.zip']) {
  const source=name==='companion.zip'?'companion/how-i-code.zip':`companion/how-i-code/${name}`;
  assert.deepEqual(await readFile(resolve(root,'writing/how-i-code-data',name)),await readFile(source));
}
if (!drafts) {
  assert(!paths.some(p=>p.includes('_article-preview')),'Unpublished preview in standard build');
} else {
  assert((await readFile(resolve(root,'writing/_article-preview.html'),'utf8')).includes('noindex'));
}
console.log(`Verified ${manifest.pages.length} migrated routes, Brain, CS224R and How I Code publication indexes, and ${manifest.assets.length} faithfully copied assets; drafts ${drafts?'included only for local review':'excluded'}.`);
