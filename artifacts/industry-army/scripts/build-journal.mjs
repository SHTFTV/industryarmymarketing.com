import { buildTradeGuides } from './trade-guides.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {createServer} from 'vite';
import { renderStaticPage } from './render-static-page.mjs';
const root=process.cwd(),dist=path.join(root,'dist');
let journal=JSON.parse(fs.readFileSync(path.join(root,'src/data/buildJournal.json'),'utf8'));
const markets=JSON.parse(fs.readFileSync(path.join(root,'src/data/seoMarkets.json'),'utf8'));
// Brand pages live at /brands/<name>; their old /blog/ story addresses forward there.
const brandPortfolio=JSON.parse(fs.readFileSync(path.join(root,'src/data/brandPortfolio.json'),'utf8'));
const brandStorySlugs=new Set(brandPortfolio.map(b=>b.slug));
const brandRoutes=['/brands',...brandPortfolio.map(b=>'/brands/'+b.slug.replace(/-iam-brand-creation-management$/,''))];
const template=fs.readFileSync(path.join(dist,'index.html'),'utf8');
fs.writeFileSync(path.join(dist,'iam-client-shell.html'), template);
fs.writeFileSync(path.join(dist,'journal-runtime-shell.html'),
 template.replace('<div id="root"></div>','<div id="root" data-journal-runtime-shell></div>'));
globalThis.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
try {
 const {render}=await server.ssrLoadModule('/src/journal-prerender.tsx');
 const {blogPosts}=await server.ssrLoadModule('/src/data/blogPosts.ts');
 const {homepageJournal}=await server.ssrLoadModule('/src/lib/homepageJournal.mjs');
 const cardKeys=['slug','title','brand','category','publishedAt','date','image','imageAlt','excerpt','pain'];
 fs.writeFileSync(path.join(dist,'journal-index.json'),JSON.stringify({schemaVersion:1,posts:homepageJournal(blogPosts).map(p=>Object.fromEntries(cardKeys.filter(k=>p[k]!==undefined).map(k=>[k,p[k]])))}));
 const imageCorrections=JSON.parse(fs.readFileSync(path.join(root,'../../operations/iam/image-correction-receipts.json'),'utf8'));
 const publisherState=JSON.parse(fs.readFileSync(path.join(root,'../../operations/iam/state.json'),'utf8'));
 const postBySlug=new Map(homepageJournal(blogPosts).map(p=>[p.slug,p]));
 const receiptEvents=new Map();
 for(const receipt of publisherState.receipts??[]){
  const p=postBySlug.get(receipt.slug),row=publisherState.rows?.[receipt.slug];
  if(!p||row?.status==="withdrawn"||!Number.isFinite(Date.parse(receipt.verifiedAt))||!Number.isFinite(Date.parse(p.publishedAt))||(receipt.productionVerified!==true&&row?.status!=='verified'))continue;
  const event={id:'industryarmymarketing.com:'+p.slug,site:'industryarmymarketing.com',status:'done',title:p.title,url:'https://www.industryarmymarketing.com/blog/'+p.slug,publishedAt:p.publishedAt,verifiedAt:receipt.verifiedAt,checkedAt:receipt.verifiedAt,featuredImageUrl:'https://www.industryarmymarketing.com'+p.image,featuredImageCredit:p.imageAlt??null,featuredImageType:/original AI/i.test(p.imageAlt??'')?'ai-illustration':/screenshot|website|preview/i.test(p.imageAlt??'')?'website-screenshot':'unknown',featuredImageStatus:imageCorrections.receipts.some(r=>r.image===p.image&&r.desktopVerified&&r.phoneVerified&&r.upscaled===false&&r.dimensions?.[0]===1600&&r.dimensions?.[1]===900&&r.sha256===crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',r.image))).digest('hex'))?'verified':'unknown',runUrl:receipt.runUrl??null,runTrigger:receipt.trigger??'unknown',sotVersion:receipt.rules?.sotVersion??null,policyVersion:null,receiptState:'publisher-verified-publication'};
  const old=receiptEvents.get(p.slug);if(!old||Date.parse(old.verifiedAt)<Date.parse(event.verifiedAt))receiptEvents.set(p.slug,event);
 }
 fs.writeFileSync(path.join(dist,'publication-results.json'),JSON.stringify({schemaVersion:1,events:[...receiptEvents.values()].sort((a,b)=>Date.parse(a.publishedAt)-Date.parse(b.publishedAt)),scope:'Actual retained sole-publisher verification receipts; legacy articles without receipts are not fabricated as newly verified.',imageNote:'Image URL/credit comes from current canonical content; current visual compliance is checked separately.'}));

 let sitemap=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');
 const sitemapRoutes = [...sitemap.matchAll(/<loc>https:\/\/www\.industryarmymarketing\.com(\/[^<]*)<\/loc>/g)].map(([, route]) => route);
 // Blog articles and contractor territory lookups have their own serving paths.
 const editorialRoutes = sitemapRoutes.filter(route => !/^\/(blog\/|contractors\/)/.test(route));
 const routes = new Set([
  ...editorialRoutes, '/eyespyr', '/contractors', '/snow-removal-marketing',
  '/steel-stud-drywall-marketing', '/mission', '/dofollow-backlinks',
  '/guest-post', '/contact', '/network', '/how-it-works', '/blog',
  '/brand-creation-management-vancouver', '/seo', '/seo/united-states',
  '/case-studies', '/weddings-ecosystem', '/sitemap', '/ai-indexing-audit', '/seo-audit',
  ...markets.map(m => '/seo/' + m.slug), ...journal.filter(p => !brandStorySlugs.has(p.slug)).map(p => '/blog/' + p.slug),
  ...brandRoutes,
 ]);
 const writePage = (route, page) => {
  const target = path.join(dist, route, 'index.html');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, page);
  if (route !== '/') fs.writeFileSync(path.join(dist, route + '.html'), page);
 };
 for (const route of routes) {
  const page = renderStaticPage(template, render(route), route);
  if (route === '/blog' && process.env.VERCEL === '1') {
   fs.writeFileSync(path.join(dist, 'journal-listing-base.html'), page);
  } else {
   writePage(route, page);
  }
 }

 // Serve the supplied standalone pillar after static origin normalization.
 const playbook = '/seo-aeo-geo-llm-eeat-playbook';
 writePage(playbook, fs.readFileSync(path.join(root, 'content', playbook.slice(1) + '.html'), 'utf8'));
 const playbookUrl = 'https://www.industryarmymarketing.com' + playbook;
 if (!sitemap.includes('<loc>' + playbookUrl + '</loc>')) {
  sitemap = sitemap.replace('</urlset>', '<url><loc>' + playbookUrl + '</loc><lastmod>2026-12-16</lastmod></url></urlset>');
 }

 // These territory lookup routes deliberately carry noindex in the client.
 // Generate an entry point for each actual record, so imaginary territories get a 404.
 const territoryShell = template.replace('</head>', '<meta name="robots" content="noindex"></head>');
 for (const file of fs.readdirSync(path.join(root, 'src/data/contractors'))) {
  const record = /^([a-z0-9-]+)__([a-z0-9-]+)\.ts$/.exec(file);
  if (record) writePage('/contractors/' + record[1] + '/' + record[2], territoryShell);
 }
 fs.writeFileSync(path.join(dist,'404.html'),
  renderStaticPage(template, render('/__iam-not-found'), null));
 if(!sitemap.includes('https://www.industryarmymarketing.com/brand-creation-management-vancouver'))sitemap=sitemap.replace('</urlset>','<url><loc>https://www.industryarmymarketing.com/brand-creation-management-vancouver</loc></url></urlset>');
 for(const route of ['/eyespyr','/contractors','/snow-removal-marketing', '/steel-stud-drywall-marketing','/mission','/dofollow-backlinks', '/guest-post','/contact','/network','/how-it-works','/seo','/seo/united-states',...markets.map(m=>'/seo/'+m.slug)]){const u='https://www.industryarmymarketing.com'+route;if(!sitemap.includes('<loc>'+u+'</loc>'))sitemap=sitemap.replace('</urlset>',`<url><loc>${u}</loc></url></urlset>`);}
 for(const route of brandRoutes){const u='https://www.industryarmymarketing.com'+route;if(!sitemap.includes('<loc>'+u+'</loc>'))sitemap=sitemap.replace('</urlset>',`<url><loc>${u}</loc></url></urlset>`);}
 for(const slug of brandStorySlugs){sitemap=sitemap.replace(new RegExp(`<url>\\s*<loc>https://www\\.industryarmymarketing\\.com/blog/${slug}</loc>[\\s\\S]*?</url>\\s*`,'g'),'');}
 for(const p of journal) {
  if(brandStorySlugs.has(p.slug))continue;
  const u='https://www.industryarmymarketing.com/blog/'+p.slug;
  const lastmod=(p.updatedAt||p.publishedAt).slice(0,10);
  if(!sitemap.includes(`<loc>${u}</loc>`))sitemap=sitemap.replace('</urlset>',`<url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url></urlset>`);
  else if(p.updatedAt){
   const loc=sitemap.indexOf(`<loc>${u}</loc>`);
   if(loc>=0){
    const start=sitemap.lastIndexOf('<url>',loc),end=sitemap.indexOf('</url>',loc)+6;
    if(start>=0&&end>loc){
     const old=sitemap.slice(start,end);
     const updated=/<lastmod>[^<]*<\/lastmod>/.test(old)?old.replace(/<lastmod>[^<]*<\/lastmod>/,`<lastmod>${lastmod}</lastmod>`):old.replace('</url>',`<lastmod>${lastmod}</lastmod></url>`);
     sitemap=sitemap.slice(0,start)+updated+sitemap.slice(end);
    }
   }
  }
 }
 // Standalone trade directories must not enter the React prerender loop.
 const tradePaths = ["","plumbing/","roofing/","electrical/","hvac/","framing/","demolition/","excavation/","painting/"];
 const cityGuides = buildTradeGuides(fs, path, dist);
 const discoveryRoutes = [...cityGuides, '/case-studies', '/weddings-ecosystem', '/sitemap',
  ...tradePaths.map(part => '/contractor-marketing/' + part)];
 for (const route of discoveryRoutes) {
  const url = 'https://www.industryarmymarketing.com' + route;
  const html = fs.readFileSync(path.join(dist, route, 'index.html'), 'utf8');
  const canonical = html.match(/<link\b[^>]*\brel="canonical"[^>]*>/i)?.[0];
  if (!canonical?.includes('href="' + url + '"') || /<meta\b[^>]*\bnoindex\b/i.test(html)) {
   console.warn('Skipping noncanonical or excluded page:', route);
   continue;
  }
  if (!sitemap.includes('<loc>' + url + '</loc>')) {
   sitemap = sitemap.replace('</urlset>', '<url><loc>' + url + '</loc></url></urlset>');
  }
 }
 fs.writeFileSync(path.join(dist,'sitemap.xml'),sitemap);
 let rss=fs.readFileSync(path.join(dist,'rss.xml'),'utf8');
 const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const items=journal.filter(p=>!rss.includes('/blog/'+p.slug+'</link>')).map(p=>`<item><title>${esc(p.title)}</title><link>https://www.industryarmymarketing.com/blog/${p.slug}</link><guid>https://www.industryarmymarketing.com/blog/${p.slug}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join('');
 rss=rss.replace('<item>',items+'<item>');fs.writeFileSync(path.join(dist,'rss.xml'),rss);
 if(process.env.VERCEL==='1'){
  fs.renameSync(path.join(dist,'sitemap.xml'),path.join(dist,'journal-base-sitemap.xml'));
  fs.renameSync(path.join(dist,'rss.xml'),path.join(dist,'journal-base-rss.xml'));
 }
 fs.writeFileSync(path.join(dist,'source-version.json'),JSON.stringify({schemaVersion:1,repository:'SHTFTV/industryarmymarketing.com',sourceCommit:process.env.VERCEL_GIT_COMMIT_SHA||process.env.GITHUB_SHA||null,sotSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'../../docs/IAM-SOT.md'))).digest('hex'),journalSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'src/data/buildJournal.json'))).digest('hex')})+'\n');
 console.log('Prerendered IAM homepage, blog and '+journal.length+' build-journal articles.');
} finally {await server.close();}
