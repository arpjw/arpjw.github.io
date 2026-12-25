import { defineConfig } from 'astro/config';
import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('./docs/migration-manifest.json',import.meta.url),'utf8'));
const directories=new Set(manifest.pages.filter(p=>p.url.endsWith('/') && p.url!=='/').map(p=>p.url.slice(0,-1)));
const aliases=new Map(manifest.pages.map(p=>[`/${p.file}`,p.url]));
const drafts = process.env.INCLUDE_DRAFTS === '1';
export default defineConfig({
  site: 'https://aryasomu.com',
  output: 'static',
  compressHTML: false,
  trailingSlash: 'ignore',
  build: { format: 'file' },
  outDir: drafts ? './.preview-dist' : './dist',
  devToolbar: { enabled: false },
  integrations: [{
    name: 'local-drafts',
    hooks: {
      'astro:server:setup': ({server}) => {
        // Inspect the raw URL before Astro normalizes it for file-format routes.
        server.middlewares.use((req,res,next)=>{
          const url=new URL(req.url || '/', 'http://localhost');
          const target=directories.has(url.pathname)?`${url.pathname}/`:aliases.get(url.pathname);
          if(target && target!==url.pathname){res.writeHead(301,{Location:target+url.search});res.end();return;}
          next();
        });
      },
      'astro:config:setup': ({ injectRoute }) => {
        injectRoute({pattern:'/writing/_building-persistent-memory-for-coding-agents',entrypoint:'./src/drafts/BrainRedirect.astro'});
        if (!drafts) return;
        injectRoute({pattern:'/writing/_article-preview',entrypoint:'./src/drafts/ArticlePreview.astro'});
      },
    },
  }],
});
